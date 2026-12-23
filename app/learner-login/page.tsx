"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { usePortal } from "@/components/portal/PortalProvider";
import { ApiError } from "@/lib/api/client";
import { setSession } from "@/lib/auth/session";
import { learnerLoginService } from "@/services";

export default function LearnerLoginPage() {
  const router = useRouter();
  const { logIn, isLoggedIn, hydrated } = usePortal();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Covers both "already logged in" and "just logged in"
  useEffect(() => {
    if (hydrated && isLoggedIn) router.replace("/learner-dashboard");
  }, [hydrated, isLoggedIn, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};

    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = { email: email.trim(), password };
    console.log("Learner login form data:", { ...payload, password: "***" });

    setServerError("");
    setSubmitting(true);
    try {
      const res = await learnerLoginService.login(payload);
      setSession(res.token);
      logIn(res.data.user);
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-surface rounded-2xl border border-line p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,37,84,0.06)]"
      >
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-block font-heading text-2xl font-bold text-ink"
          >
            <span className="text-kl-violet">Kidu</span>
            <span className="text-kl-orange">Land</span>
          </Link>
          <h1 className="mt-3 font-display uppercase text-2xl font-bold text-ink">
            Learner Login
          </h1>
          <p className="mt-1 text-sm text-subtle">
            Sign in to view your saved favorites and recent learning progress.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="learner-login-email"
              className="text-sm font-semibold text-ink"
            >
              Email Address
            </Label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-subtle absolute left-3.5 top-3.5"
                aria-hidden="true"
              />
              <Input
                id="learner-login-email"
                type="email"
                placeholder="parent@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email)
                    setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                aria-invalid={Boolean(errors.email)}
                className="h-11 pl-10 rounded-xl bg-page/60 border-line-strong"
              />
            </div>
            {errors.email && (
              <p className="text-xs font-medium text-danger">{errors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="learner-login-password"
                className="text-sm font-semibold text-ink"
              >
                Password
              </Label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-link hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-subtle absolute left-3.5 top-3.5"
                aria-hidden="true"
              />
              <PasswordInput
                id="learner-login-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password)
                    setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                aria-invalid={Boolean(errors.password)}
                className="h-11 pl-10 rounded-xl bg-page/60 border-line-strong"
              />
            </div>
            {errors.password && (
              <p className="text-xs font-medium text-danger">
                {errors.password}
              </p>
            )}
          </div>

          {serverError && (
            <p
              role="alert"
              className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
            >
              {serverError}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-kl-violet hover:bg-[#9D74F8] text-white font-semibold cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-subtle">
          New to KiduLand?{" "}
          <Link
            href="/signup"
            className="font-semibold text-link hover:underline"
          >
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
