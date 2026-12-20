/**
 * The learner's tokens. This is the only module that reads or writes them.
 *
 * The backend returns tokens in the response body, so they live in
 * localStorage; any script running on this origin can read them.
 */
import type { AuthTokens } from "@/types/auth";

export const SESSION_STORAGE_KEY = "kiduland_learner_session_v1";

const expiredListeners = new Set<() => void>();

export function getSession(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(SESSION_STORAGE_KEY) ?? "null",
    );
    return typeof parsed?.accessToken === "string" &&
      typeof parsed?.refreshToken === "string"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function setSession({ accessToken, refreshToken }: AuthTokens) {
  window.localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({ accessToken, refreshToken }),
  );
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing was saved either
  }
}

/** True while there is a refresh token that has not expired yet. */
export function hasLiveSession(): boolean {
  const session = getSession();
  if (!session) return false;
  try {
    const payload = session.refreshToken
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const { exp } = JSON.parse(window.atob(payload));
    return typeof exp !== "number" || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/** Called when the server says the session is over (revoked or expired). */
export function onSessionExpired(listener: () => void) {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

export function expireSession() {
  clearSession();
  expiredListeners.forEach((listener) => listener());
}
