"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { ApiError } from '@/services/apiClient';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ layout */

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-kl-sky">{eyebrow}</p>
        )}
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-subtle">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  className,
  children,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn('rounded-2xl border border-line bg-surface p-5 sm:p-6', className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-heading text-lg font-bold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-subtle">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.06] text-subtle">
        <Icon className="h-6 w-6" />
      </span>
      <p className="mt-4 font-heading text-base font-bold text-ink">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-subtle">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------- forms */

export const inputClass = 'h-11 rounded-xl bg-page/60 border-line-strong';
export const textareaClass =
  'w-full min-w-0 rounded-xl border border-line-strong bg-page/60 px-3 py-2.5 text-sm text-ink outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20';
export const selectClass =
  'h-11 w-full rounded-xl border border-line-strong bg-page/60 px-3 text-sm text-ink outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive';
export const primaryButtonClass =
  'h-11 rounded-xl bg-kl-violet px-5 font-semibold text-white hover:bg-[#9D74F8] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60';
export const secondaryButtonClass =
  'h-11 rounded-xl border-line-strong bg-surface px-4 font-semibold text-ink hover:bg-soft cursor-pointer';

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="flex items-baseline gap-2 text-sm font-semibold text-ink">
        {label}
        {optional && <span className="text-xs font-medium text-subtle">(optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : (
        hint && <p className="text-xs text-subtle">{hint}</p>
      )}
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
      {message}
    </p>
  );
}

/**
 * A large drop area that also opens the file picker. With `directory` the
 * picker selects a whole folder.
 */
export function FileDrop({
  id,
  accept,
  multiple = false,
  directory = false,
  title,
  hint,
  invalid,
  onFiles,
  children,
}: {
  id?: string;
  accept?: string;
  multiple?: boolean;
  directory?: boolean;
  title: string;
  hint?: string;
  invalid?: boolean;
  onFiles: (files: File[]) => void;
  children?: React.ReactNode;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // React has no typed prop for folder picking
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (directory) input.setAttribute('webkitdirectory', '');
    else input.removeAttribute('webkitdirectory');
  }, [directory]);

  const take = useCallback(
    (list: FileList | null) => {
      const files = list ? Array.from(list) : [];
      if (files.length) onFiles(multiple || directory ? files : files.slice(0, 1));
    },
    [onFiles, multiple, directory],
  );

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!directory) take(e.dataTransfer.files);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
          dragging
            ? 'border-kl-violet bg-kl-violet/10'
            : invalid
              ? 'border-danger/60 bg-danger/5'
              : 'border-line-strong bg-page/40 hover:border-kl-violet/60 hover:bg-kl-violet/5',
        )}
      >
        <UploadCloud className="h-8 w-8 text-kl-violet" aria-hidden="true" />
        <span className="font-heading text-sm font-bold text-ink">{title}</span>
        {hint && <span className="text-xs text-subtle">{hint}</span>}
        {children}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple || directory}
        className="sr-only"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs font-semibold text-subtle">
        <span>{label}</span>
        <span className="tabular-nums">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-white/[0.08]"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-kl-violet to-kl-sky transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/**
 * A chosen file plus a blob URL to preview it. The URL is freed when the file
 * is replaced or the component goes away.
 */

export function usePickedFile() {
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null);
  const urlRef = useRef<string | null>(null);

  const pick = useCallback((file: File | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = file ? URL.createObjectURL(file) : null;
    urlRef.current = url;
    setPicked(file && url ? { file, url } : null);
  }, []);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    },
    [],
  );

  return [picked, pick] as const;
}

/* -------------------------------------------------------------------- data */

export function errorText(err: unknown): string {
  if (err instanceof ApiError || err instanceof Error) return err.message;
  return 'Something went wrong. Please try again.';
}

/**
 * Loads data for a screen. Pass a stable `load` (useCallback); call `reload`
 * after a change.
 */
export function useAdminData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    load().then(
      (data) => alive && setState({ data, loading: false }),
      (err) => alive && setState({ error: errorText(err), loading: false }),
    );
    return () => {
      alive = false;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
