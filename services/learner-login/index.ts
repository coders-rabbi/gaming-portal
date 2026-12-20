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
} as const;

export const learnerLoginService = {
  signup: (payload: SignupPayload) =>
    api.post<ApiResponse<KidsRegistration>>(ENDPOINTS.signup, payload),

  login: (payload: LoginPayload) =>
    api.post<LearnerLoginResponse>(ENDPOINTS.login, payload),

  /** Revokes the session on the server. */
  logout: () => api.post<unknown>(ENDPOINTS.logout, undefined, { auth: true }),
};
