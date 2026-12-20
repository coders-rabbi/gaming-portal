/**
 * Tiny fetch-based API client. Every frontend service goes through this, so
 * the base URL, JSON handling and error shape live in one place.
 *
 * Base URL comes from NEXT_PUBLIC_API_URL (see .env.example).
 */
import { expireSession, getSession, setSession } from "@/lib/auth/session";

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

export interface RequestOptions extends Omit<RequestInit, "body" | "method"> {
  /** Appended to the URL as ?key=value (empty values are skipped). */
  query?: Query;
  /** Send the learner's access token; refreshes it once if it has expired. */
  auth?: boolean;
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

async function send(
  method: string,
  path: string,
  body: unknown,
  { query, headers, auth, ...init }: RequestOptions,
): Promise<Response> {
  const token = auth ? getSession()?.accessToken : undefined;
  try {
    return await fetch(buildUrl(path, query), {
      ...init,
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network down, CORS blocked, server unreachable...
    throw new ApiError("Network error. Please check your connection.", 0);
  }
}

let refreshing: Promise<boolean> | null = null;

/**
 * The server rotates refresh tokens and revokes the session if an old one is
 * replayed, so only one refresh may run at a time (across tabs too).
 */
function refreshSession(staleAccessToken: string): Promise<boolean> {
  const run = async () => {
    const session = getSession();
    if (!session) return false;
    // Another request or tab already refreshed
    if (session.accessToken !== staleAccessToken) return true;

    const res = await send(
      "POST",
      "/learner-auth/refresh-token",
      { refreshToken: session.refreshToken },
      {},
    );
    const data = (await parseBody(res)) as
      | { token?: { accessToken: string; refreshToken: string } }
      | undefined;
    if (!res.ok || !data?.token) return false;
    setSession(data.token);
    return true;
  };

  refreshing ??= (
    navigator.locks
      ? navigator.locks.request("kiduland-refresh", run)
      : run()
  ).finally(() => {
    refreshing = null;
  }) as Promise<boolean>;
  return refreshing;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const usedToken = options.auth ? getSession()?.accessToken : undefined;
  let res = await send(method, path, body, options);

  if (res.status === 401 && usedToken) {
    if (await refreshSession(usedToken)) {
      res = await send(method, path, body, options);
    }
    if (res.status === 401) expireSession();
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
