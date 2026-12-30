/** Admin login. Server side: kiduland-server module admin-auth. */
import { apiClientRaw } from "../apiClient";
import type { LoginPayload } from "@/types/auth";
import type { AdminLoginResponse } from "@/types/admin";

export const adminLogin = async (
  payload: LoginPayload,
): Promise<AdminLoginResponse> => {
  return apiClientRaw<AdminLoginResponse["data"]>("/admin-auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  }) as Promise<AdminLoginResponse>; // login also sends `token`
};

/** Revokes the admin session on the server. */
export const adminLogout = async (): Promise<void> => {
  await apiClientRaw("/admin-auth/logout", { method: "POST", auth: "admin" });
};
