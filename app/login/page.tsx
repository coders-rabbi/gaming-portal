"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { CheckCircle2, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};

    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setSubmitted(true);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,37,84,0.06)]"
      >
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-block font-heading text-2xl font-bold text-[#172554]"
          >
            Bright<span className="text-[#3563E9]">Play</span>
          </Link>
          <h1 className="mt-3 font-heading text-2xl font-bold text-[#172554]">
            Welcome Back
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Sign in to view your saved favorites and recent learning progress.
          </p>
        </div>

        {submitted ? (
          <div className="rounded-xl bg-[#48C78E]/15 border border-[#48C78E]/40 p-5 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-[#172554]">
              Login Preview Ready
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Authentication is frontend-only in this preview phase. Continue to explore your learner dashboard!
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center h-10 rounded-xl bg-[#3563E9] text-white text-sm font-semibold hover:bg-[#2851CC] transition-colors"
              >
                Open Learner Dashboard
              </Link>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-semibold text-[#64748B] hover:text-[#172554] cursor-pointer"
              >
                Back to form
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-sm font-semibold text-[#172554]">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="explorer@brightplay.edu"
                  aria-invalid={Boolean(errors.email)}
                  className="h-11 pl-10 rounded-xl bg-[#F5F8FF]/50 border-[#DCE5F2]"
                />
              </div>
              {errors.email && (
                <p className="text-xs font-medium text-[#E11D48]">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password" className="text-sm font-semibold text-[#172554]">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#3563E9] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  className="h-11 pl-10 rounded-xl bg-[#F5F8FF]/50 border-[#DCE5F2]"
                />
              </div>
              {errors.password && (
                <p className="text-xs font-medium text-[#E11D48]">{errors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#3563E9] hover:bg-[#2851CC] text-white font-semibold cursor-pointer"
            >
              Sign In
            </Button>

            <div className="relative py-2 flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-[#64748B] whitespace-nowrap">or continue with</span>
              <Separator className="flex-1" />
            </div>

            {/* Visual-Only Google Login Button */}
            <Button
              type="button"
              variant="outline"
              onClick={() => setSubmitted(true)}
              className="w-full h-11 rounded-xl border-[#DCE5F2] bg-white hover:bg-[#F5F8FF] text-[#172554] font-semibold gap-2.5 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-[#E8F1FF] text-[#3563E9] font-heading font-bold text-xs flex items-center justify-center">
                G
              </span>
              <span>Continue with Google</span>
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#64748B]">
          New to BrightPlay?{' '}
          <Link href="/signup" className="font-semibold text-[#3563E9] hover:underline">
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
