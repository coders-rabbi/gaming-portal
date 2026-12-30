import { api } from "@/lib/api/client";
import type {
  ApiResponse,
  KidsRegistration,
  LearnerLoginResponse,
  LoginPayload,
  SignupPayload,
} from "@/types/auth";

/** Learner endpoints (relative to NEXT_PUBLIC_API_URL). */
const ENDPOINTS = {
  signup: "/kids-registration",
  login: "/learner-auth/login",
  logout: "/learner-auth/logout",
  forgotPassword: "/learner-auth/forgot-password",
  checkResetToken: "/learner-auth/reset-password/verify",
  resetPassword: "/learner-auth/reset-password",
} as const;

export const learnerLoginService = {
  signup: (payload: SignupPayload) =>
    api.post<ApiResponse<KidsRegistration>>(ENDPOINTS.signup, payload),

  login: (payload: LoginPayload) =>
    api.post<LearnerLoginResponse>(ENDPOINTS.login, payload),

  /** Revokes the session on the server. */
  logout: () => api.post<unknown>(ENDPOINTS.logout, undefined, { auth: true }),

  /** Emails a one-time reset link. The answer is the same whether or not the email has an account. */
  forgotPassword: (email: string) => api.post<unknown>(ENDPOINTS.forgotPassword, { email }),

  /** Whether a reset link (its token) can still be used. */
  checkResetToken: (token: string) =>
    api
      .post<ApiResponse<{ valid: boolean }>>(ENDPOINTS.checkResetToken, { token })
      .then((res) => Boolean(res.data?.valid)),

  /** Sets the new password; the link then stops working and every device is logged out. */
  resetPassword: (token: string, password: string, confirmPassword: string) =>
    api.post<unknown>(ENDPOINTS.resetPassword, { token, password, confirmPassword }),
};
