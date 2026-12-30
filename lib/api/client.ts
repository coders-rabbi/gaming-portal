/**
 * Tiny fetch-based API client. Every frontend service goes through this, so
 * the base URL, JSON handling and error shape live in one place.
 *
 * Base URL comes from NEXT_PUBLIC_API_URL (see .env.example).
 */
import { adminSession } from "@/lib/auth/adminSession";
import { learnerSession } from "@/lib/auth/session";
import type { TokenStore } from "@/lib/auth/tokenStore";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  /** Parsed response body (if the server sent one). */
  readonly data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

/** Whose tokens a request carries. */
export type AuthRealm = "learner" | "admin";

export interface RequestOptions extends Omit<RequestInit, "body" | "method"> {
  /** Appended to the URL as ?key=value (empty values are skipped). */
  query?: Query;
  /**
   * Send an access token and refresh it once if it has expired.
   * `true` means the learner's; `"admin"` the administrator's.
   */
  auth?: boolean | AuthRealm;
  /**
   * Upload progress, 0 to 1. Only for FormData bodies; the request then goes
   * through XMLHttpRequest, because fetch cannot report upload progress.
   */
  onUploadProgress?: (fraction: number) => void;
}

interface RealmConfig {
  store: TokenStore;
  refreshPath: string;
  lockName: string;
}

const REALMS: Record<AuthRealm, RealmConfig> = {
  learner: {
    store: learnerSession,
    refreshPath: "/learner-auth/refresh-token",
    lockName: "kiduland-refresh",
  },
  admin: {
    store: adminSession,
    refreshPath: "/admin-auth/refresh-token",
    lockName: "kiduland-admin-refresh",
  },
};

function realmOf(auth: RequestOptions["auth"]): RealmConfig | null {
  if (!auth) return null;
  return REALMS[auth === true ? "learner" : auth];
}

function buildUrl(path: string, query?: Query): string {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(data: unknown, fallback: string): string {
  // Validation errors: the useful text is in errorSources, not in message.
  if (data && typeof data === "object" && "errorSources" in data) {
    const sources = (data as { errorSources: unknown }).errorSources;
    if (Array.isArray(sources)) {
      const messages = sources
        .map((source) => source?.message)
        .filter((message) => typeof message === "string" && message);
      if (messages.length) return messages.join(", ");
    }
  }
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message: unknown }).message;
    if (typeof message === "string" && message) return message;
    if (Array.isArray(message) && message.length) return message.join(", ");
  }
  return typeof data === "string" && data ? data : fallback;
}

const NETWORK_ERROR = "Network error. Please check your connection.";

/** Upload through XHR so progress can be reported. */
function sendWithProgress(
  method: string,
  url: string,
  body: FormData | Blob,
  headers: Record<string, string>,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal | null,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      const noBody = [204, 205, 304].includes(xhr.status);
      resolve(
        new Response(noBody ? null : xhr.responseText, { status: xhr.status }),
      );
    };
    xhr.onerror = () => reject(new ApiError(NETWORK_ERROR, 0));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    if (signal) {
      if (signal.aborted) return xhr.abort();
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send(body);
  });
}

/**
 * Sends one file straight to the storage bucket, using an upload address the
 * API handed out. No token goes along: the address itself carries the permission.
 */
export async function putFile(
  uploadUrl: string,
  file: File,
  onProgress: (fraction: number) => void = () => {},
): Promise<void> {
  const res = await sendWithProgress("PUT", uploadUrl, file, { "Content-Type": file.type }, onProgress);
  if (!res.ok) throw new ApiError("The storage refused the file. Please try again.", res.status);
}

async function send(
  method: string,
  path: string,
  body: unknown,
  { query, headers, auth, onUploadProgress, ...init }: RequestOptions,
): Promise<Response> {
  const token = realmOf(auth)?.store.get()?.accessToken;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    // FormData sets its own multipart boundary
    ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };
  const url = buildUrl(path, query);

  if (isForm && onUploadProgress) {
    return sendWithProgress(method, url, body, finalHeaders, onUploadProgress, init.signal);
  }

  try {
    return await fetch(url, {
      ...init,
      method,
      headers: finalHeaders,
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    // Network down, CORS blocked, server unreachable...
    throw new ApiError(NETWORK_ERROR, 0);
  }
}

const refreshing = new Map<RealmConfig, Promise<boolean>>();

/**
 * The server rotates refresh tokens and revokes the session if an old one is
 * replayed, so only one refresh per realm may run at a time (across tabs too).
 */
function refreshSession(realm: RealmConfig, staleAccessToken: string): Promise<boolean> {
  const run = async () => {
    const session = realm.store.get();
    if (!session) return false;
    // Another request or tab already refreshed
    if (session.accessToken !== staleAccessToken) return true;

    const res = await send(
      "POST",
      realm.refreshPath,
      { refreshToken: session.refreshToken },
      {},
    );
    const data = (await parseBody(res)) as
      | { token?: { accessToken: string; refreshToken: string } }
      | undefined;
    if (!res.ok || !data?.token) return false;
    realm.store.set(data.token);
    return true;
  };

  let pending = refreshing.get(realm);
  if (!pending) {
    pending = (
      (navigator.locks ? navigator.locks.request(realm.lockName, run) : run()) as Promise<boolean>
    ).finally(() => {
      refreshing.delete(realm);
    });
    refreshing.set(realm, pending);
  }
  return pending;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const realm = realmOf(options.auth);
  const usedToken = realm?.store.get()?.accessToken;
  let res = await send(method, path, body, options);

  if (res.status === 401 && realm && usedToken) {
    if (await refreshSession(realm, usedToken)) {
      res = await send(method, path, body, options);
    }
    if (res.status === 401) realm.store.expire();
  }

  const data = await parseBody(res);
  if (!res.ok) {
    throw new ApiError(
      errorMessage(data, `Request failed (${res.status})`),
      res.status,
      data,
    );
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>("GET", path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, body, options),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>("DELETE", path, undefined, options),
};
