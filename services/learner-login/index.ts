/**
 * Learner signup, login and password reset. Server side: kiduland-server
 * modules learner-auth and kidsRegistration.
 */
import { apiClient, apiClientRaw, ApiResponse } from "../apiClient";
import type {
  KidsRegistration,
  LearnerLoginResponse,
  LoginPayload,
  SignupPayload,
} from "@/types/auth";

export const learnerSignup = async (
  payload: SignupPayload,
): Promise<ApiResponse<KidsRegistration>> => {
  return apiClientRaw<KidsRegistration>("/kids-registration", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const learnerLogin = async (
  payload: LoginPayload,
): Promise<LearnerLoginResponse> => {
  return apiClientRaw<LearnerLoginResponse["data"]>("/learner-auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  }) as Promise<LearnerLoginResponse>; // login also sends `token`
};

/** Revokes the session on the server. */
export const learnerLogout = async (): Promise<void> => {
  await apiClientRaw("/learner-auth/logout", { method: "POST", auth: true });
};

/** Emails a one-time reset link. The answer is the same whether or not the email has an account. */
export const forgotPassword = async (email: string): Promise<void> => {
  await apiClientRaw("/learner-auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

/** Whether a reset link (its token) can still be used. */
export const checkResetToken = async (token: string): Promise<boolean> => {
  const data = await apiClient<{ valid: boolean } | undefined>(
    "/learner-auth/reset-password/verify",
    { method: "POST", body: JSON.stringify({ token }) },
  );
  return Boolean(data?.valid);
};

/** Sets the new password; the link then stops working and every device is logged out. */
export const resetPassword = async (
  token: string,
  password: string,
  confirmPassword: string,
): Promise<void> => {
  await apiClientRaw("/learner-auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password, confirmPassword }),
  });
};
