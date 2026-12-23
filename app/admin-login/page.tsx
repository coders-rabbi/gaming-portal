"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Lock, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";
import { safeAdminRedirect } from "@/components/admin/RequireAdmin";
import { ApiError } from "@/lib/api/client";
import { adminAuthService } from "@/services";

export default function AdminLoginPage() {
  const router = useRouter();
  const { admin, hydrated, logIn } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Covers both "already signed in" and "just signed in"
  useEffect(() => {
    if (!hydrated || !admin) return;
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(safeAdminRedirect(next));
  }, [hydrated, admin, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!password) {
      nextErrors.password = "Please enter your password.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setServerError("");
    setSubmitting(true);
    try {
      const res = await adminAuthService.login({ email: email.trim(), password });
      logIn(res.data.user, res.token);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Brand side (large screens) */}
      <section className="relative hidden overflow-hidden border-r border-white/[0.06] bg-shell lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(40rem 26rem at 0% 0%, rgb(139 92 246 / 0.28), transparent 60%), radial-gradient(34rem 22rem at 100% 100%, rgb(56 189 248 / 0.16), transparent 60%)",
          }}
        />
        <Link href="/" className="relative inline-flex w-fit items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky">
          <Image src="/brand/wordmark.webp" alt="KiduLand" width={480} height={152} unoptimized priority className="h-12 w-auto" />
        </Link>

        <div className="relative max-w-md">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-kl-yellow">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Admin console
          </p>
          <h2 className="mt-5 font-display text-4xl font-bold leading-tight text-white">
            KiduLand <span className="kl-accent-violet">dashboard</span>.
          </h2>
        </div>

        <p className="relative text-xs text-subtle/70">Staff only. Every sign-in is recorded.</p>
      </section>

      {/* Form side */}
      <section className="flex items-center justify-center px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center lg:text-left">
            <Image
              src="/brand/mark.webp"
              alt=""
              width={128}
              height={128}
              unoptimized
              className="mx-auto h-14 w-14 lg:hidden"
            />
            <h1 className="mt-4 font-display text-3xl font-bold uppercase text-ink lg:mt-0">Admin Sign In</h1>
            <p className="mt-1.5 text-sm text-subtle">
              Use your administrator account.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_10px_30px_rgba(23,37,84,0.06)] sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-login-email" className="text-sm font-semibold text-ink">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-subtle" aria-hidden="true" />
                  <Input
                    id="admin-login-email"
                    type="email"
                    autoComplete="username"
                    placeholder="admin@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    aria-invalid={Boolean(errors.email)}
                    className="h-11 rounded-xl border-line-strong bg-page/60 pl-10"
                  />
                </div>
                {errors.email && <p className="text-xs font-medium text-danger">{errors.email}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-login-password" className="text-sm font-semibold text-ink">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-subtle" aria-hidden="true" />
                  <PasswordInput
                    id="admin-login-password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    aria-invalid={Boolean(errors.password)}
                    className="h-11 rounded-xl border-line-strong bg-page/60 pl-10"
                  />
                </div>
                {errors.password && <p className="text-xs font-medium text-danger">{errors.password}</p>}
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
                className="h-11 w-full cursor-pointer rounded-xl bg-kl-violet font-semibold text-white hover:bg-[#9D74F8] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-subtle lg:text-left">
            <Link href="/" className="inline-flex items-center gap-1.5 font-semibold text-link hover:underline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to KiduLand
            </Link>
          </p>
        </motion.div>
      </section>
    </main>
  );
}
