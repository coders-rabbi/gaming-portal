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
        <span className="block h-1 w-8 rounded-full bg-[#FFD54F] mb-3" aria-hidden="true" />
        <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase leading-tight text-white text-balance">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 text-sm sm:text-[15px] text-[#A7B4D6] max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-white/30 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FFD54F] hover:border-[#FFD54F] hover:text-[#172554] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
