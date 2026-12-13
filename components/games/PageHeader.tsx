import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface PageHeaderProps {
  icon: React.ReactNode;
  /** Tile gradient behind the icon. */
  colors?: [string, string];
  title: string;
  accent?: string;
  description?: string;
  /** Only real counts. */
  count?: number;
  breadcrumb?: { href: string; label: string }[];
}

/** Compact page title strip for discovery pages: never a hero, games follow right away. */
export function PageHeader({
  icon,
  colors = ['#8B5CF6', '#6D28D9'],
  title,
  accent,
  description,
  count,
  breadcrumb,
}: PageHeaderProps) {
  return (
    <header className="mb-5 sm:mb-6">
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-3">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-subtle">
            {breadcrumb.map((item) => (
              <li key={item.href} className="flex items-center gap-1.5">
                <Link href={item.href} className="font-semibold hover:text-white">
                  {item.label}
                </Link>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </li>
            ))}
            <li className="font-bold text-ink" aria-current="page">
              {title}
              {accent ? ` ${accent}` : ''}
            </li>
          </ol>
        </nav>
      )}
      <div className="flex items-center gap-3.5 sm:gap-4">
        <span
          className="relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-white ring-1 ring-white/20 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.8)]"
          style={{ background: `linear-gradient(150deg, ${colors[0]}, ${colors[1]})` }}
          aria-hidden="true"
        >
          <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
          <span className="relative">{icon}</span>
        </span>
        <div className="min-w-0">
          <h1 className="font-heading text-[26px] sm:text-[34px] font-bold leading-tight tracking-tight text-white">
            {title}
            {accent && (
              <>
                {' '}
                <span className="kl-accent-violet">{accent}</span>
              </>
            )}
          </h1>
          {(description || count !== undefined) && (
            <p className="mt-0.5 text-sm sm:text-[15px] text-subtle line-clamp-2">
              {count !== undefined && (
                <span className="font-bold text-ink">
                  {count} {count === 1 ? 'game' : 'games'}
                </span>
              )}
              {count !== undefined && description ? ' · ' : ''}
              {description}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}
