import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionHref?: string;
}

export function SectionHeading({
  title,
  subtitle,
  actionLabel,
  actionHref,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-[28px] font-bold tracking-tight text-[#172554] text-balance">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm sm:text-[15px] text-[#64748B] max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3563E9] hover:text-[#2349C5] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
