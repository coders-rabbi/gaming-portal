import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export type AccentTone = 'violet' | 'lime' | 'sky' | 'orange';

const ACCENT_CLASS: Record<AccentTone, string> = {
  violet: 'kl-accent-violet',
  lime: 'kl-accent-lime',
  sky: 'kl-accent-sky',
  orange: 'kl-accent-orange',
};

export interface SectionHeaderProps {
  id?: string;
  icon?: React.ReactNode;
  /** Plain part of the title, e.g. "Popular". */
  title: string;
  /** Coloured part of the title, e.g. "Games". */
  accent?: string;
  tone?: AccentTone;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  /** Extra controls on the right (e.g. scroll arrows). */
  children?: React.ReactNode;
  as?: 'h1' | 'h2';
}

/** Two-tone section title with an icon, optional subtitle and a "View All" pill. */
export function SectionHeader({
  id,
  icon,
  title,
  accent,
  tone = 'violet',
  subtitle,
  href,
  hrefLabel = 'View All',
  children,
  as: Heading = 'h2',
}: SectionHeaderProps) {
  return (
    <div className="mb-3.5 sm:mb-4 flex items-end justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        {icon && (
          <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center" aria-hidden="true">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <Heading
            id={id}
            className="font-heading text-[22px] sm:text-[28px] font-bold leading-tight tracking-tight text-ink text-balance"
          >
            {title}
            {accent && (
              <>
                {' '}
                <span className={ACCENT_CLASS[tone]}>{accent}</span>
              </>
            )}
          </Heading>
          {subtitle && <p className="mt-0.5 text-sm text-subtle truncate">{subtitle}</p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {children}
        {href && (
          <Link
            href={href}
            className="group/va inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 text-sm font-bold text-ink ring-1 ring-white/10 transition-colors hover:bg-kl-violet hover:ring-kl-violet focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky"
          >
            <span className="hidden sm:inline">{hrefLabel}</span>
            <span className="sm:hidden">All</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover/va:translate-x-0.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
