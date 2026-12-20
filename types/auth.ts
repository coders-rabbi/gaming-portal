/** Body of the signup request (password is plain text over HTTPS; the server hashes it). */
export interface SignupPayload {
  learnerName: string;
  parentName: string;
  email: string;
  phone: string;
  password: string;
  relationshipWithChild: string;
  preferredLanguage: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

/** Mirrors the `KidsRegistration` model as the API returns it (no password). */
export interface KidsRegistration {
  id: string;
  learnerName: string;
  parentName: string;
  email: string;
  phone: string;
  relationshipWithChild: string;
  preferredLanguage: string;
  created_at: string;
  updated_at: string;
}

/** The user object in the learner login response. */
export type LearnerUser = Pick<
  KidsRegistration,
  "id" | "learnerName" | "parentName" | "email" | "preferredLanguage"
>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** Envelope every successful API response uses. */
export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message?: string;
  data: T;
}

export type LearnerLoginResponse = ApiResponse<{ user: LearnerUser }> & {
  token: AuthTokens;
};
