"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Heart,
  Languages,
  Lock,
  Mail,
  Phone,
  User,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import { ApiError } from "@/lib/api/client";
import { learnerLoginService } from "@/services";

const RELATIONSHIPS = ["Mother", "Father", "Guardian", "Other"] as const;
const LANGUAGES = ["Bangla", "English"] as const;

const FIELD_CLASS = "h-11 pl-10 rounded-xl bg-page/60 border-line-strong";
const SELECT_CLASS =
  "h-11 w-full pl-10 pr-3 rounded-xl bg-page/60 border border-line-strong text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-violet cursor-pointer";

/** Matches the `KidsRegistration` model (confirmPassword is only a UI check). */
interface SignupForm {
  learnerName: string;
  parentName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  relationshipWithChild: string;
  preferredLanguage: string;
}

const INITIAL_FORM: SignupForm = {
  learnerName: "",
  parentName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  relationshipWithChild: "",
  preferredLanguage: "",
};

export default function SignUpPage() {
  const [form, setForm] = useState<SignupForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const setField = (field: keyof SignupForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!form.learnerName.trim()) {
      nextErrors.learnerName = "Please enter a learner name or nickname.";
    }
    if (!form.parentName.trim()) {
      nextErrors.parentName = "Please enter the parent or guardian name.";
    }
    if (!form.email.trim() || !form.email.includes("@")) {
      nextErrors.email = "Please enter a valid parent or student email.";
    }
    if (!/^\+?[0-9\s-]{7,15}$/.test(form.phone.trim())) {
      nextErrors.phone = "Please enter a valid phone number.";
    }
    if (!form.relationshipWithChild) {
      nextErrors.relationshipWithChild = "Please select your relationship.";
    }
    if (!form.preferredLanguage) {
      nextErrors.preferredLanguage = "Please select a preferred language.";
    }
    if (form.password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      learnerName: form.learnerName.trim(),
      parentName: form.parentName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      relationshipWithChild: form.relationshipWithChild,
      preferredLanguage: form.preferredLanguage,
    };
    console.log("Signup form data:", { ...payload, password: "***" });

    setServerError("");
    setSubmitting(true);
    try {
      await learnerLoginService.signup(payload);
      setSubmitted(true);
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
        className="w-full max-w-md sm:max-w-2xl bg-surface rounded-2xl border border-line p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,37,84,0.06)]"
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
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-subtle">
            Save favorite learning games and personalize recommendations.
          </p>
        </div>

        {submitted ? (
          <div className="rounded-xl bg-[#48C78E]/15 border border-[#48C78E]/40 p-5 text-center space-y-3">
            <CheckCircle2
              className="w-8 h-8 text-success mx-auto"
              aria-hidden="true"
            />
            <h2 className="font-heading text-lg font-bold text-ink">
              Account Created
            </h2>
            <p className="text-xs sm:text-sm text-subtle">
              Your account is ready. Log in with your email and password.
            </p>
            <Link
              href="/learner-login"
              className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-kl-violet text-white text-sm font-semibold hover:bg-[#9D74F8] transition-colors"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="signup-learner-name"
                label="Learner Name"
                icon={User}
                value={form.learnerName}
                onChange={(v) => setField("learnerName", v)}
                placeholder="Maya Lin"
                error={errors.learnerName}
              />

              <TextField
                id="signup-parent-name"
                label="Parent / Guardian Name"
                icon={Users}
                value={form.parentName}
                onChange={(v) => setField("parentName", v)}
                placeholder="Parent's full name"
                error={errors.parentName}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="signup-email"
                label="Email Address"
                icon={Mail}
                type="email"
                value={form.email}
                onChange={(v) => setField("email", v)}
                placeholder="parent@example.com"
                error={errors.email}
              />

              <TextField
                id="signup-phone"
                label="Phone Number"
                icon={Phone}
                type="tel"
                value={form.phone}
                onChange={(v) => setField("phone", v)}
                placeholder="01XXXXXXXXX"
                error={errors.phone}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                id="signup-relationship"
                label="Relationship With Child"
                icon={Heart}
                value={form.relationshipWithChild}
                onChange={(v) => setField("relationshipWithChild", v)}
                placeholder="Select relationship"
                options={RELATIONSHIPS}
                error={errors.relationshipWithChild}
              />

              <SelectField
                id="signup-language"
                label="Preferred Language"
                icon={Languages}
                value={form.preferredLanguage}
                onChange={(v) => setField("preferredLanguage", v)}
                placeholder="Select language"
                options={LANGUAGES}
                error={errors.preferredLanguage}
              />
            </div>

            <TextField
              id="signup-password"
              label="Password"
              icon={Lock}
              type="password"
              value={form.password}
              onChange={(v) => setField("password", v)}
              placeholder="At least 6 characters"
              error={errors.password}
            />

            <TextField
              id="signup-confirm-password"
              label="Confirm Password"
              icon={Lock}
              type="password"
              value={form.confirmPassword}
              onChange={(v) => setField("confirmPassword", v)}
              placeholder="Re-enter your password"
              error={errors.confirmPassword}
            />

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
              {submitting ? "Creating account..." : "Create Account"}
            </Button>

            <div className="relative py-2 flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-subtle whitespace-nowrap">
                or sign up with
              </span>
              <Separator className="flex-1" />
            </div>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-subtle">
          Already have an account?{" "}
          <Link
            href="/learner-login"
            className="font-semibold text-link hover:underline"
          >
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

type IconType = React.ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

function TextField({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
}: {
  id: string;
  label: string;
  icon: IconType;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </Label>
      <div className="relative">
        <Icon
          className="w-4 h-4 text-subtle absolute left-3.5 top-3.5"
          aria-hidden="true"
        />
        {type === "password" ? (
          <PasswordInput
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            className={FIELD_CLASS}
          />
        ) : (
          <Input
            id={id}
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            className={FIELD_CLASS}
          />
        )}
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

function SelectField({
  id,
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  options,
  error,
}: {
  id: string;
  label: string;
  icon: IconType;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: readonly string[];
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </Label>
      <div className="relative">
        <Icon
          className="w-4 h-4 text-subtle absolute left-3.5 top-3.5 pointer-events-none"
          aria-hidden="true"
        />
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={`${SELECT_CLASS} ${value ? "" : "text-subtle"}`}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option} value={option} className="text-ink bg-surface">
              {option}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
