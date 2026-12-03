"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-[#121F4A] rounded-2xl border border-white/10 p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,37,84,0.06)]"
      >
        <div className="mb-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A7B4D6] hover:text-[#55C8F5] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Login</span>
          </Link>
          <h1 className="mt-4 font-display uppercase text-2xl font-bold text-white">
            Reset Your Password
          </h1>
          <p className="mt-1 text-sm text-[#A7B4D6]">
            Enter the email linked to your BrightPlay account and we&apos;ll send a reset preview link.
          </p>
        </div>

        {sent ? (
          <div className="rounded-xl bg-[#48C78E]/15 border border-[#48C78E]/40 p-5 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#6EE7A8] mx-auto" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-white">
              Check Your Inbox
            </h2>
            <p className="text-xs sm:text-sm text-[#A7B4D6]">
              If an account exists for <strong>{email}</strong>, password reset instructions would arrive shortly.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-[#FFD54F] text-[#172554] text-sm font-semibold hover:bg-[#FFC928] transition-colors"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email" className="text-sm font-semibold text-white">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A7B4D6] absolute left-3.5 top-3.5" aria-hidden="true" />
                <Input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="parent@example.com"
                  aria-invalid={Boolean(error)}
                  className="h-11 pl-10 rounded-xl bg-[#0A1330]/60 border-white/15"
                />
              </div>
              {error && <p className="text-xs font-medium text-[#FB7185]">{error}</p>}
            </div>

            <Button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#FFD54F] hover:bg-[#FFC928] text-[#172554] font-semibold cursor-pointer"
            >
              Send Reset Link
            </Button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
