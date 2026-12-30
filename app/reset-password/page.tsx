"use client";

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Loader2, Lock, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { learnerLoginService } from '@/services/learner-login';

/** Same rule as signup and the server. */
const MIN_PASSWORD = 6;

export default function ResetPasswordPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-surface rounded-2xl border border-line p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,37,84,0.06)]"
      >
        {/* useSearchParams needs a Suspense boundary in a statically rendered page */}
        <Suspense fallback={<Checking />}>
          <ResetPasswordCard />
        </Suspense>
      </motion.div>
    </div>
  );
}

function Checking() {
  return (
    <div className="py-10 flex flex-col items-center gap-3 text-subtle" role="status">
      <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
      <p className="text-sm">Checking your reset link…</p>
    </div>
  );
}

type LinkState = 'checking' | 'valid' | 'invalid';

function ResetPasswordCard() {
  const token = useSearchParams().get('token') ?? '';
  const [linkState, setLinkState] = useState<LinkState>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!/^[a-f0-9]{64}$/.test(token)) {
      setLinkState('invalid');
      return;
    }
    learnerLoginService
      .checkResetToken(token)
      .then((ok) => alive && setLinkState(ok ? 'valid' : 'invalid'))
      // The server could not be reached: let them try, the submit says why it fails.
      .catch(() => alive && setLinkState('valid'));
    return () => {
      alive = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < MIN_PASSWORD) next.password = `Password must be at least ${MIN_PASSWORD} characters.`;
    if (!confirm) next.confirm = 'Please type the new password again.';
    else if (confirm !== password) next.confirm = 'The two passwords do not match.';
    setErrors(next);
    setServerError('');
    if (next.password || next.confirm) return;

    setSaving(true);
    try {
      await learnerLoginService.resetPassword(token, password, confirm);
      setDone(true);
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : 'Could not change the password. Please try again.';
      if (/invalid or has expired/i.test(msg)) setLinkState('invalid');
      else setServerError(msg);
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <div className="mb-6">
      <Link
        href="/learner-login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-subtle hover:text-link transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to Login</span>
      </Link>
      <h1 className="mt-4 font-display uppercase text-2xl font-bold text-ink">Set a New Password</h1>
      <p className="mt-1 text-sm text-subtle">Choose a new password for your KiduLand account.</p>
    </div>
  );

  if (linkState === 'checking') return <>{header}<Checking /></>;

  if (done) {
    return (
      <>
        {header}
        <div className="rounded-xl bg-[#48C78E]/15 border border-[#48C78E]/40 p-5 text-center space-y-3" role="status">
          <CheckCircle2 className="w-8 h-8 text-success mx-auto" aria-hidden="true" />
          <h2 className="font-heading text-lg font-bold text-ink">Password Changed!</h2>
          <p className="text-xs sm:text-sm text-subtle">
            Your old password no longer works, and you have been logged out on every device. Log in with your new password.
          </p>
          <Link
            href="/learner-login"
            className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-kl-violet text-white text-sm font-semibold hover:bg-[#9D74F8] transition-colors"
          >
            Log In
          </Link>
        </div>
      </>
    );
  }

  if (linkState === 'invalid') {
    return (
      <>
        {header}
        <div className="rounded-xl bg-kl-yellow/10 border border-kl-yellow/40 p-5 text-center space-y-3" role="alert">
          <TriangleAlert className="w-8 h-8 text-kl-yellow mx-auto" aria-hidden="true" />
          <h2 className="font-heading text-lg font-bold text-ink">This Link Doesn&apos;t Work</h2>
          <p className="text-xs sm:text-sm text-subtle">
            Reset links work only once and expire after 30 minutes. Ask for a new one and use the latest email.
          </p>
          <Link
            href="/forgot-password"
            className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-kl-violet text-white text-sm font-semibold hover:bg-[#9D74F8] transition-colors"
          >
            Send a New Link
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="new-password" className="text-sm font-semibold text-ink">
            New Password
          </Label>
          <div className="relative">
            <Lock className="w-4 h-4 text-subtle absolute left-3.5 top-3.5" aria-hidden="true" />
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              placeholder={`At least ${MIN_PASSWORD} characters`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
              }}
              aria-invalid={Boolean(errors.password)}
              className="h-11 pl-10 rounded-xl bg-page/60 border-line-strong"
            />
          </div>
          {errors.password && <p className="text-xs font-medium text-danger">{errors.password}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm-password" className="text-sm font-semibold text-ink">
            Confirm New Password
          </Label>
          <div className="relative">
            <Lock className="w-4 h-4 text-subtle absolute left-3.5 top-3.5" aria-hidden="true" />
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              placeholder="Type it again"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (errors.confirm) setErrors((p) => ({ ...p, confirm: undefined }));
              }}
              aria-invalid={Boolean(errors.confirm)}
              className="h-11 pl-10 rounded-xl bg-page/60 border-line-strong"
            />
          </div>
          {errors.confirm && <p className="text-xs font-medium text-danger">{errors.confirm}</p>}
        </div>

        {serverError && (
          <p className="text-xs font-medium text-danger" role="alert">
            {serverError}
          </p>
        )}

        <Button
          type="submit"
          disabled={saving}
          className="w-full h-11 rounded-xl bg-kl-violet hover:bg-[#9D74F8] text-white font-semibold cursor-pointer disabled:opacity-70"
        >
          {saving ? 'Saving…' : 'Save New Password'}
        </Button>
      </form>
    </>
  );
}
