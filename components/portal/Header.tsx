"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Coins, Compass, Crown, Gamepad2, LayoutDashboard } from 'lucide-react';
import { MobileNavigation } from '@/components/portal/MobileNavigation';
import { ThemeToggle } from '@/components/portal/ThemeToggle';
import { usePortal } from '@/components/portal/PortalProvider';
import { useLibrary } from '@/components/library/LibraryProvider';
import { libraryCategoryHref } from '@/types/gameLibrary';

const NAV_LINKS = [
  { href: '/games', label: 'All Games', icon: Gamepad2 },
  { href: '/categories', label: 'Categories', icon: Compass },
];

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F]';

export function Header() {
  const pathname = usePathname();
  const { isLoggedIn, hydrated, wallet } = usePortal();
  const { categories } = useLibrary();

  return (
    <header className="sticky top-0 z-40 w-full text-white shadow-[0_4px_16px_rgba(15,29,71,0.18)]">
      {/* Top bar */}
      <div className="bg-[#0F1D47]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-5 min-w-0">
            <Link
              href="/"
              className={`font-heading text-lg sm:text-[22px] font-bold tracking-tight whitespace-nowrap shrink-0 rounded-md px-1 ${FOCUS_RING}`}
            >
              Bright<span className="text-[#55C8F5]">Play</span>
            </Link>

            <span className="hidden md:block h-7 w-px bg-white/15" aria-hidden="true" />

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-2">
              {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                const isActive = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${FOCUS_RING} ${
                      isActive ? 'bg-white/10 text-white' : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {/* Hidden until the saved session is read, so the wrong state never flashes */}
            <div className={`flex items-center gap-1.5 sm:gap-3 ${hydrated ? '' : 'invisible'}`}>
              {isLoggedIn ? (
                <>
                  <WalletPill
                    label="Coins"
                    value={wallet.coins}
                    icon={<Coins className="w-3.5 h-3.5" aria-hidden="true" />}
                    iconClass="bg-[#FFD54F] text-[#172554]"
                  />
                  <WalletPill
                    label="Tokens"
                    value={wallet.tokens}
                    icon={<Crown className="w-3.5 h-3.5" aria-hidden="true" />}
                    iconClass="bg-[#8B5CF6] text-white"
                  />
                  <Link
                    href="/dashboard"
                    aria-label="My dashboard"
                    title="My Dashboard"
                    className={`inline-flex items-center justify-center h-10 w-10 rounded-full bg-[#FFD54F] text-[#172554] hover:bg-[#FFC928] transition-colors shrink-0 ${FOCUS_RING}`}
                  >
                    <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className={`inline-flex items-center justify-center h-9 px-3.5 rounded-lg text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap ${FOCUS_RING}`}
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className={`inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#FFD54F] text-[#172554] text-sm font-bold hover:bg-[#FFC928] transition-colors whitespace-nowrap ${FOCUS_RING}`}
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>

            <MobileNavigation />
          </div>
        </div>
      </div>

      {/* Category bar */}
      <div className="bg-[#1B2B5E] border-t border-white/10">
        <div className="max-w-7xl mx-auto pl-2 pr-3 sm:pl-4 sm:pr-6 lg:pl-6 lg:pr-8 flex items-center gap-2">
        <nav aria-label="Game categories" className="flex-1 min-w-0">
        <ul className="flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => {
            const href = libraryCategoryHref(category.slug);
            const isActive = pathname === href;
            return (
              <li key={category.slug} className="shrink-0 lg:flex-1">
                <Link
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex items-center justify-center h-11 px-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFD54F] ${
                    isActive ? 'text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {category.name}
                  {isActive && (
                    <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-[3px] w-8 rounded-t-full bg-[#FFD54F]" aria-hidden="true" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        </nav>
        <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

interface WalletPillProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  iconClass: string;
}

function WalletPill({ label, value, icon, iconClass }: WalletPillProps) {
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);

  return (
    <Link
      href="/dashboard?tab=topup"
      title={`${label}: top up`}
      className={`inline-flex items-center gap-1.5 sm:gap-2 h-10 pl-1.5 pr-2.5 sm:pr-3.5 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 transition-colors ${FOCUS_RING}`}
    >
      <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 ${iconClass}`}>
        {icon}
      </span>
      <span className="flex flex-col leading-none tabular-nums">
        <span className="text-xs sm:text-[13px] font-bold">
          <span className="sm:hidden">{compact}</span>
          <span className="hidden sm:inline">{value.toLocaleString('en-US')}</span>
        </span>
        <span className="sr-only sm:not-sr-only sm:mt-0.5 sm:text-[10px] text-white/60">{label}</span>
      </span>
    </Link>
  );
}
