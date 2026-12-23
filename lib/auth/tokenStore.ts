/**
 * One saved pair of tokens (access + refresh) in localStorage. The learner and
 * the admin each get their own store, so logging in as one never touches the other.
 *
 * The backend returns tokens in the response body, so they live in
 * localStorage; any script running on this origin can read them.
 */
import type { AuthTokens } from "@/types/auth";

export interface TokenStore {
  readonly storageKey: string;
  get(): AuthTokens | null;
  set(tokens: AuthTokens): void;
  clear(): void;
  /** True while there is a refresh token that has not expired yet. */
  hasLive(): boolean;
  /** Called when the server says the session is over (revoked or expired). */
  onExpired(listener: () => void): () => void;
  expire(): void;
}

export function createTokenStore(storageKey: string): TokenStore {
  const expiredListeners = new Set<() => void>();

  const get = (): AuthTokens | null => {
    if (typeof window === "undefined") return null;
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
      return typeof parsed?.accessToken === "string" &&
        typeof parsed?.refreshToken === "string"
        ? parsed
        : null;
    } catch {
      return null;
    }
  };

  const clear = () => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Storage unavailable: nothing was saved either
    }
  };

  return {
    storageKey,
    get,
    set({ accessToken, refreshToken }) {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ accessToken, refreshToken }),
      );
    },
    clear,
    hasLive() {
      const session = get();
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
    },
    onExpired(listener) {
      expiredListeners.add(listener);
      return () => {
        expiredListeners.delete(listener);
      };
    },
    expire() {
      clear();
      expiredListeners.forEach((listener) => listener());
    },
  };
}
