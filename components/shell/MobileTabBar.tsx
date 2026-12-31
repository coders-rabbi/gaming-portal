"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PRIMARY_NAV, isActive } from '@/components/shell/nav';
import { useLibrary } from '@/components/library/LibraryProvider';

/** Phone navigation: a thumb-friendly bottom tab bar. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { categories } = useLibrary();
  const hasEducational = categories.some((c) => c.slug === 'educational');
  const tabs = [
    PRIMARY_NAV[0], // Home
    PRIMARY_NAV[1], // All Games
    PRIMARY_NAV[2], // Categories
    ...(hasEducational ? [PRIMARY_NAV[3]] : [PRIMARY_NAV[5]]), // Learn (or New)
    PRIMARY_NAV[6], // Video Courses
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-shell/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold focus-visible:outline-none focus-visible:bg-white/5"
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-kl-violet text-white shadow-[0_6px_16px_-6px_rgba(139,92,246,0.9)]' : ''
                  }`}
                >
                  <Icon
                    className="h-5 w-5"
                    style={active ? undefined : { color: item.tint }}
                    aria-hidden="true"
                  />
                </span>
                <span className={active ? 'text-white' : 'text-subtle'}>{item.short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
