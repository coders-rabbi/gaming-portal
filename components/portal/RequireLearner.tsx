"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePortal } from "@/components/portal/PortalProvider";

/**
 * Shows its children only to a logged-in learner. This is a UI guard: the data
 * itself must be protected by the API.
 */
export function RequireLearner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { hydrated, isLoggedIn } = usePortal();

  useEffect(() => {
    if (hydrated && !isLoggedIn) router.replace("/learner-login");
  }, [hydrated, isLoggedIn, router]);

  if (!hydrated || !isLoggedIn) {
    return (
      <p role="status" className="py-24 text-center text-sm text-subtle">
        Loading...
      </p>
    );
  }
  return children;
}
