import { api } from "@/lib/api/client";
import type { LoginPayload } from "@/types/auth";

/**
 * Admin auth endpoints (relative to NEXT_PUBLIC_API_URL). Not used yet:
 * `login` is a placeholder path until the admin login page is wired up.
 */
const ENDPOINTS = {
  login: "/admin-auth/login",
} as const;

export const authService = {
  login: (payload: LoginPayload) => api.post<unknown>(ENDPOINTS.login, payload),
};
