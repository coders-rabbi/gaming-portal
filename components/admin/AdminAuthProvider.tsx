"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  ADMIN_SESSION_STORAGE_KEY,
  ADMIN_USER_STORAGE_KEY,
  adminSession,
  clearAdminUser,
  getAdminUser,
  setAdminUser,
} from "@/lib/auth/adminSession";
import { adminAuthService } from "@/services/admin-auth";
import type { AuthTokens } from "@/types/auth";
import type { AdminUser } from "@/types/admin";

interface AdminAuthValue {
  /** The signed-in administrator, or null. Always null before hydration. */
  admin: AdminUser | null;
  hydrated: boolean;
  /** Call with the admin login response. */
  logIn: (user: AdminUser, tokens: AuthTokens) => void;
  logOut: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

const listeners = new Set<() => void>();
let snapshotCache: { raw: string; admin: AdminUser | null } | null = null;

function notify() {
  snapshotCache = null;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab logged in or out
  const onStorage = (event: StorageEvent) => {
    if (event.key !== ADMIN_SESSION_STORAGE_KEY && event.key !== ADMIN_USER_STORAGE_KEY) return;
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): AdminUser | null {
  const raw = `${localStorage.getItem(ADMIN_SESSION_STORAGE_KEY)}|${localStorage.getItem(ADMIN_USER_STORAGE_KEY)}`;
  if (snapshotCache?.raw === raw) return snapshotCache.admin;
  const admin = adminSession.hasLive() ? getAdminUser() : null;
  snapshotCache = { raw, admin };
  return admin;
}

const getServerSnapshot = () => null;
const subscribeNoop = () => () => {};

function forgetAdmin() {
  adminSession.clear();
  clearAdminUser();
  notify();
}

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const admin = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const logIn = useCallback((user: AdminUser, tokens: AuthTokens) => {
    adminSession.set(tokens);
    setAdminUser(user);
    notify();
  }, []);

  const logOut = useCallback(async () => {
    try {
      await adminAuthService.logout();
    } catch {
      // Server unreachable or session already gone: still log out here
    }
    forgetAdmin();
  }, []);

  // The server revoked the session (or the refresh token expired)
  useEffect(() => adminSession.onExpired(forgetAdmin), []);

  const value = useMemo(
    () => ({ admin, hydrated, logIn, logOut }),
    [admin, hydrated, logIn, logOut],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  return ctx;
}
