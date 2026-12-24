'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { AtSign, CheckCircle2, MessageSquareText, Phone, Send, Tag, UserRound } from 'lucide-react';
import { CONTACT_INFO } from '@/lib/contact';

type Field = 'name' | 'email' | 'phone' | 'subject' | 'message';
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const EMPTY: Values = { name: '', email: '', phone: '', subject: '', message: '' };

const LIMITS = { name: 80, email: 120, phone: 24, subject: 100, message: 1500 } as const;

/** One tap fills the Subject box. */
const SUBJECT_IDEAS = ['Game feedback', 'New game idea', 'For my school', 'Report a problem'];

function validate(v: Values): Errors {
  const e: Errors = {};
  const name = v.name.trim();
  const email = v.email.trim();
  const phone = v.phone.trim();
  const subject = v.subject.trim();
  const message = v.message.trim();

  if (!name) e.name = 'Please tell us your name.';
  else if (name.length < 2) e.name = 'Your name looks too short.';

  if (!email) e.email = 'We need your email to reply.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = 'That email doesn’t look right.';

  if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) e.phone = 'Use digits only, e.g. +880 1712-345678.';

  if (!subject) e.subject = 'Add a subject, or tap one of the ideas.';

  if (!message) e.message = 'Write your message here.';
  else if (message.length < 10) e.message = 'Please write a little more (at least 10 letters).';

  return e;
}

function buildMailto(v: Values): string {
  const body = [
    `Name: ${v.name.trim()}`,
    `Email: ${v.email.trim()}`,
    v.phone.trim() ? `Phone: ${v.phone.trim()}` : null,
    '',
    v.message.trim(),
  ]
    .filter((line) => line !== null)
    .join('\n');
  const subject = `[KiduLand] ${v.subject.trim()}`;
  return `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function ContactForm() {
  const uid = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (field: Field, value: string) => {
    const next = { ...values, [field]: value.slice(0, LIMITS[field]) };
    setValues(next);
    // After the first submit attempt, re-check as the user types.
    if (touched) setErrors(validate(next));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    const found = validate(values);
    setErrors(found);
    const first = (Object.keys(found) as Field[])[0];
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    window.location.href = buildMailto(values);
    setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-kl-lime/30 bg-kl-lime/10 p-6 sm:p-8 text-center space-y-4" role="status">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-kl-lime text-[#14210A] shadow-[0_8px_24px_rgba(163,230,53,0.35)]">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </span>
        <h3 className="font-heading text-2xl font-bold text-ink">Almost there!</h3>
        <p className="text-sm sm:text-[15px] text-subtle max-w-md mx-auto leading-relaxed">
          Your email app should open with the message ready. Just press <b className="text-ink">Send</b> there.
          Nothing opened? Write to us at{' '}
          <a href={`mailto:${CONTACT_INFO.email}`} className="font-bold text-link hover:underline break-all">
            {CONTACT_INFO.email}
          </a>
          .
        </p>
        <button
          type="button"
          onClick={() => {
            setValues(EMPTY);
            setErrors({});
            setTouched(false);
            setSent(false);
          }}
          className="inline-flex h-11 items-center rounded-full border border-line-strong px-6 text-sm font-bold text-ink transition-colors hover:border-kl-violet hover:bg-kl-violet"
        >
          Write another message
        </button>
      </div>
    );
  }

  const field = (name: Field) => ({
    id: `${uid}-${name}`,
    name,
    value: values[name],
    maxLength: LIMITS[name],
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${uid}-${name}-error` : undefined,
  });

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id={`${uid}-name`} label="Full Name" icon={<UserRound />} error={errors.name} tint="#F472B6">
          <input
            {...field('name')}
            type="text"
            autoComplete="name"
            placeholder="Enter your full name"
            onChange={(e) => set('name', e.target.value)}
            className={inputClass(!!errors.name)}
          />
        </FormField>

        <FormField id={`${uid}-email`} label="Email Address" icon={<AtSign />} error={errors.email} tint="#38BDF8">
          <input
            {...field('email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="your.email@example.com"
            onChange={(e) => set('email', e.target.value)}
            className={inputClass(!!errors.email)}
          />
        </FormField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id={`${uid}-phone`}
          label="Phone Number"
          hint="optional"
          icon={<Phone />}
          error={errors.phone}
          tint="#A3E635"
        >
          <input
            {...field('phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+880 1XXX-XXXXXX"
            onChange={(e) => set('phone', e.target.value)}
            className={inputClass(!!errors.phone)}
          />
        </FormField>

        <FormField id={`${uid}-subject`} label="Subject" icon={<Tag />} error={errors.subject} tint="#FB923C">
          <input
            {...field('subject')}
            type="text"
            placeholder="What is it about?"
            onChange={(e) => set('subject', e.target.value)}
            className={inputClass(!!errors.subject)}
          />
        </FormField>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Subject ideas">
        {SUBJECT_IDEAS.map((idea) => {
          const active = values.subject === idea;
          return (
            <button
              key={idea}
              type="button"
              aria-pressed={active}
              onClick={() => set('subject', idea)}
              className={`h-8 rounded-full border px-3.5 text-xs font-bold transition-colors ${
                active
                  ? 'border-kl-orange bg-kl-orange text-[#2A1300]'
                  : 'border-line-strong text-subtle hover:border-kl-orange/60 hover:text-ink'
              }`}
            >
              {idea}
            </button>
          );
        })}
      </div>

      <FormField id={`${uid}-message`} label="Message" icon={<MessageSquareText />} error={errors.message} tint="#FACC15">
        <textarea
          {...field('message')}
          rows={6}
          placeholder="Enter your message here…"
          onChange={(e) => set('message', e.target.value)}
          className={`${inputClass(!!errors.message)} h-auto min-h-[150px] resize-y py-3.5 leading-relaxed`}
        />
        <span className="pointer-events-none absolute bottom-2.5 right-4 text-[11px] font-semibold tabular-nums text-subtle/70">
          {values.message.length}/{LIMITS.message}
        </span>
      </FormField>

      <div className="flex flex-col-reverse items-start gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-subtle max-w-[17rem] leading-relaxed text-pretty">
          Under 13? Ask a parent or teacher to help you send&nbsp;this&nbsp;💜
        </p>
        <button
          type="submit"
          className="group inline-flex h-13 items-center gap-2.5 rounded-full bg-gradient-to-r from-kl-violet to-kl-pink px-8 text-base font-extrabold text-white shadow-[0_10px_30px_-6px_rgba(139,92,246,0.7)] transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kl-violet/40"
        >
          <span>Send Message</span>
          <Send
            className="h-5 w-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </button>
      </div>
    </form>
  );
}

function inputClass(invalid: boolean): string {
  return [
    'peer w-full h-13 rounded-2xl border-2 bg-soft pl-12 pr-4 text-[15px] text-ink placeholder:text-subtle/60',
    'transition-colors outline-none focus:bg-soft-2',
    invalid
      ? 'border-danger/70 focus:border-danger'
      : 'border-transparent hover:border-line-strong focus:border-kl-violet',
  ].join(' ');
}

function FormField({
  id,
  label,
  hint,
  icon,
  tint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  tint: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-baseline gap-2 font-heading text-[15px] font-bold text-ink">
        {label}
        {hint && <span className="text-xs font-semibold text-subtle">({hint})</span>}
      </label>
      <div className="relative">
        {children}
        <span
          className="pointer-events-none absolute left-4 top-[26px] -translate-y-1/2 [&>svg]:h-[18px] [&>svg]:w-[18px]"
          style={{ color: tint }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
