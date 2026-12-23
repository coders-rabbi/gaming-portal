/**
 * The administrator's tokens and profile. This is the only module that reads or
 * writes them. Kept apart from the learner session, so an admin and a learner
 * can be signed in on the same browser without logging each other out.
 */
import { createTokenStore } from "@/lib/auth/tokenStore";
import type { AdminUser } from "@/types/admin";

export const ADMIN_SESSION_STORAGE_KEY = "kiduland_admin_session_v1";
export const ADMIN_USER_STORAGE_KEY = "kiduland_admin_user_v1";

export const adminSession = createTokenStore(ADMIN_SESSION_STORAGE_KEY);

/** The server has no "who am I" route yet, so the login response's user is kept here. */
export function getAdminUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(ADMIN_USER_STORAGE_KEY) ?? "null",
    );
    return typeof parsed?.id === "string" && typeof parsed?.email === "string"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function setAdminUser(user: AdminUser) {
  window.localStorage.setItem(ADMIN_USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAdminUser() {
  try {
    window.localStorage.removeItem(ADMIN_USER_STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing was saved either
  }
}
