"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { usePortal } from '@/components/portal/PortalProvider';

export default function SignUpPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [ageGroup, setAgeGroup] = useState<'5–7' | '8–11' | '12–15'>('8–11');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const { logIn } = usePortal();

  const completeSignIn = () => {
    logIn();
    setSubmitted(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = 'Please enter a learner name or nickname.';
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Please enter a valid parent or student email.';
    }
    if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      completeSignIn();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-[#121F4A] rounded-2xl border border-white/10 p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,37,84,0.06)]"
      >
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-block font-heading text-2xl font-bold text-white"
          >
            Bright<span className="text-[#55C8F5]">Play</span>
          </Link>
          <h1 className="mt-3 font-display uppercase text-2xl font-bold text-white">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-[#A7B4D6]">
            Save favorite learning games and personalize age recommendations.
          </p>
        </div>

        {submitted ? (
          <div className="rounded-xl bg-[#48C78E]/15 border border-[#48C78E]/40 p-5 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#6EE7A8] mx-auto" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-white">
              Account Preview Created
            </h2>
            <p className="text-xs sm:text-sm text-[#A7B4D6]">
              Registration is a frontend UI preview. Explore your personalized dashboard now!
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-[#FFD54F] text-[#172554] text-sm font-semibold hover:bg-[#FFC928] transition-colors"
            >
              Go to My Dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="signup-name" className="text-sm font-semibold text-white">
                Learner Name
              </Label>
              <div className="relative">
                <User className="w-4 h-4 text-[#A7B4D6] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="signup-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  placeholder="Maya Lin"
                  aria-invalid={Boolean(errors.name)}
                  className="h-11 pl-10 rounded-xl bg-[#0A1330]/60 border-white/15"
                />
              </div>
              {errors.name && (
                <p className="text-xs font-medium text-[#FB7185]">{errors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email" className="text-sm font-semibold text-white">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A7B4D6] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder="parent@example.com"
                  aria-invalid={Boolean(errors.email)}
                  className="h-11 pl-10 rounded-xl bg-[#0A1330]/60 border-white/15"
                />
              </div>
              {errors.email && (
                <p className="text-xs font-medium text-[#FB7185]">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-semibold text-white">
                Age Group
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {(['5–7', '8–11', '12–15'] as const).map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setAgeGroup(group)}
                    className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      ageGroup === group
                        ? 'border-[#FFD54F] bg-[#243670] text-[#55C8F5]'
                        : 'border-white/15 bg-[#121F4A] text-[#A7B4D6] hover:text-white'
                    }`}
                  >
                    Ages {group}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password" className="text-sm font-semibold text-white">
                Password
              </Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A7B4D6] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="At least 6 characters"
                  aria-invalid={Boolean(errors.password)}
                  className="h-11 pl-10 rounded-xl bg-[#0A1330]/60 border-white/15"
                />
              </div>
              {errors.password && (
                <p className="text-xs font-medium text-[#FB7185]">{errors.password}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-confirm-password" className="text-sm font-semibold text-white">
                Confirm Password
              </Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A7B4D6] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="signup-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    }
                  }}
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  className="h-11 pl-10 rounded-xl bg-[#0A1330]/60 border-white/15"
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs font-medium text-[#FB7185]">{errors.confirmPassword}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#FFD54F] hover:bg-[#FFC928] text-[#172554] font-semibold cursor-pointer"
            >
              Create Account
            </Button>

            <div className="relative py-2 flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-[#A7B4D6] whitespace-nowrap">or sign up with</span>
              <Separator className="flex-1" />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={completeSignIn}
              className="w-full h-11 rounded-xl border-white/15 bg-[#121F4A] hover:bg-[#1B2B5E] text-white font-semibold gap-2.5 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-[#243670] text-[#55C8F5] font-heading font-bold text-xs flex items-center justify-center">
                G
              </span>
              <span>Sign up with Google</span>
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#A7B4D6]">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[#55C8F5] hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
