"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/shell/Logo';
import { ACCOUNT_NAV, FOOTER_LINKS, PRIMARY_NAV, isActive, type NavItem } from '@/components/shell/nav';
import { useLibrary } from '@/components/library/LibraryProvider';

/**
 * Persistent desktop navigation. A full 232px sidebar on large screens, an
 * icon rail on tablets, hidden on phones (they get the bottom tab bar).
 */
export function Sidebar() {
  const pathname = usePathname();
  const { categories } = useLibrary();
  const hasEducational = categories.some((c) => c.slug === 'educational');
  const items = PRIMARY_NAV.filter((item) => item.href !== '/categories/educational' || hasEducational);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden md:flex w-[76px] lg:w-[232px] flex-col border-r border-white/[0.06] bg-shell">
      <div className="flex h-16 shrink-0 items-center justify-center lg:justify-start lg:px-5">
        <span className="hidden lg:block">
          <Logo uid="sb" />
        </span>
        <span className="lg:hidden">
          <Logo uid="sbc" compact />
        </span>
      </div>

      <nav aria-label="Main navigation" className="no-scrollbar flex-1 overflow-y-auto px-3 lg:px-3.5 pt-3 pb-4">
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.href}>
              <SidebarLink item={item} active={isActive(pathname, item.href)} />
            </li>
          ))}
        </ul>

        <div className="my-4 h-px bg-white/[0.06]" aria-hidden="true" />

        <ul>
          <li>
            <SidebarLink item={ACCOUNT_NAV} active={isActive(pathname, ACCOUNT_NAV.href)} />
          </li>
        </ul>

        {/* Folder categories, so every real category is one click away */}
        {categories.length > 0 && (
          <div className="mt-5 hidden lg:block">
            <p className="px-3 pb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-subtle/60">
              Browse
            </p>
            <ul className="space-y-0.5">
              {categories.map((c) => {
                const href = `/categories/${c.slug}`;
                const active = pathname === href;
                return (
                  <li key={c.slug}>
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky ${
                        active ? 'text-white bg-white/[0.06]' : 'text-subtle hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="text-xs tabular-nums text-subtle/70">{c.games.length}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      <div className="hidden lg:block shrink-0 px-5 pb-5">
        <div className="mb-4 rounded-2xl bg-gradient-to-br from-kl-violet/25 via-kl-violet/10 to-kl-sky/10 p-4 ring-1 ring-kl-violet/25">
          <p className="font-heading text-sm font-bold text-white">
            Play <span className="text-kl-sky">•</span> Learn <span className="text-kl-lime">•</span> Explore
          </p>
          <p className="mt-1 text-xs leading-relaxed text-subtle">Free browser games for ages 5–17. No downloads.</p>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-xs font-semibold text-subtle/80 hover:text-white transition-colors">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={item.label}
      className={`group relative flex items-center gap-3 rounded-xl px-0 lg:px-3 h-11 justify-center lg:justify-start text-[15px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky ${
        active
          ? 'bg-gradient-to-r from-kl-violet to-[#7C4DEB] text-white shadow-[0_8px_22px_-8px_rgba(139,92,246,0.8)]'
          : 'text-[#CBD2E1] hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      <Icon
        className="h-[22px] w-[22px] shrink-0 transition-transform duration-200 group-hover:scale-110"
        style={active ? undefined : { color: item.tint }}
        aria-hidden="true"
      />
      <span className="hidden lg:inline truncate">{item.label}</span>
      <span className="lg:hidden sr-only">{item.label}</span>
    </Link>
  );
}
