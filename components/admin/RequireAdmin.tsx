"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";

/**
 * Shows its children only to a signed-in administrator; everyone else goes to
 * /admin-login (and comes back here afterwards). This is a UI guard: the data
 * itself must be protected by the API.
 */
export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, admin } = useAdminAuth();

  useEffect(() => {
    if (hydrated && !admin) {
      router.replace(`/admin-login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, admin, router, pathname]);

  if (!hydrated || !admin) {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center text-sm text-subtle">
        Checking admin access...
      </div>
    );
  }
  return children;
}

/** Where to go after login: only paths inside /admin are accepted. */
export function safeAdminRedirect(next: string | null): string {
  if (next && /^\/admin(\/|$)/.test(next)) return next;
  return "/admin";
}
