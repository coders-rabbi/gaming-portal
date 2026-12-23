/**
 * The learner's tokens. This is the only module that reads or writes them.
 * (The admin has its own store: lib/auth/adminSession.ts.)
 *
 * The backend returns tokens in the response body, so they live in
 * localStorage; any script running on this origin can read them.
 */
import { createTokenStore } from "@/lib/auth/tokenStore";

export const SESSION_STORAGE_KEY = "kiduland_learner_session_v1";

export const learnerSession = createTokenStore(SESSION_STORAGE_KEY);

export const getSession = learnerSession.get;
export const setSession = learnerSession.set;
export const clearSession = learnerSession.clear;
/** True while there is a refresh token that has not expired yet. */
export const hasLiveSession = learnerSession.hasLive;
/** Called when the server says the session is over (revoked or expired). */
export const onSessionExpired = learnerSession.onExpired;
export const expireSession = learnerSession.expire;
