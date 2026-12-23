import { api } from "@/lib/api/client";
import type { LoginPayload } from "@/types/auth";
import type { AdminLoginResponse } from "@/types/admin";

/** Admin auth endpoints (relative to NEXT_PUBLIC_API_URL); see kiduland-server admin-auth module. */
const ENDPOINTS = {
  login: "/admin-auth/login",
  logout: "/admin-auth/logout",
} as const;

export const adminAuthService = {
  login: (payload: LoginPayload) =>
    api.post<AdminLoginResponse>(ENDPOINTS.login, payload),

  /** Revokes the admin session on the server. */
  logout: () => api.post<unknown>(ENDPOINTS.logout, undefined, { auth: "admin" }),
};
