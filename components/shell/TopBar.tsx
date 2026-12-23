"use client";

import Link from 'next/link';
import { Coins, Crown, Search, Trophy, UserRound } from 'lucide-react';
import { Logo } from '@/components/shell/Logo';
import { SearchBox } from '@/components/shell/SearchBox';
import { usePortal } from '@/components/portal/PortalProvider';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky';

/**
 * Compact sticky header: search first, account on the right.
 * showLogo: also show the logo on wide screens (for pages without the sidebar, which holds it there).
 */
export function TopBar({ showLogo = false }: { showLogo?: boolean }) {
  const { isLoggedIn, hydrated, wallet, profile } = usePortal();

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-page/85 backdrop-blur-xl supports-[backdrop-filter]:bg-page/70">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <span className={`${showLogo ? '' : 'md:hidden '}shrink-0`}>
          <Logo />
        </span>

        <SearchBox className="hidden md:block w-full max-w-[560px]" />

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <p className="hidden 2xl:flex items-center gap-2 text-sm font-extrabold text-kl-yellow">
            <Trophy className="h-5 w-5" aria-hidden="true" />
            Play More, Learn More!
          </p>

          <Link
            href="/search"
            aria-label="Search games"
            className={`md:hidden flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/10 ${RING}`}
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>

          {/* Hidden until the saved session is read, so the wrong state never flashes */}
          <div className={`flex items-center gap-2 ${hydrated ? '' : 'invisible'}`}>
            {isLoggedIn ? (
              <>
                <WalletPill label="Coins" value={wallet.coins} tone="bg-kl-yellow text-[#422006]">
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                </WalletPill>
                <WalletPill label="Tokens" value={wallet.tokens} tone="bg-kl-violet text-white">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                </WalletPill>
                <Link
                  href="/learner-dashboard"
                  aria-label={`My games (${profile.name})`}
                  title="My Games"
                  className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-kl-violet to-kl-sky font-heading text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(139,92,246,0.7)] ${RING}`}
                >
                  {profile.name.trim().charAt(0).toUpperCase() || <UserRound className="h-5 w-5" aria-hidden="true" />}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/learner-login"
                  className={`hidden sm:inline-flex h-10 items-center rounded-full px-4 text-sm font-bold text-ink hover:bg-white/[0.06] transition-colors ${RING}`}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className={`inline-flex h-10 items-center gap-2 rounded-full bg-kl-violet pl-1.5 pr-4 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(139,92,246,0.9)] transition-colors hover:bg-[#9D74F8] ${RING}`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function WalletPill({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: number;
  tone: string;
  children: React.ReactNode;
}) {
  const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  return (
    <Link
      href="/learner-dashboard?tab=topup"
      title={`${label}: ${value.toLocaleString('en-US')} — top up`}
      className={`hidden sm:inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] pl-1.5 pr-3.5 ring-1 ring-white/10 transition-colors hover:bg-white/[0.1] ${RING}`}
    >
      <span className={`flex h-7 w-7 items-center justify-center rounded-full ${tone}`}>{children}</span>
      <span className="text-sm font-extrabold tabular-nums text-white">{compact}</span>
      <span className="sr-only">{label}</span>
    </Link>
  );
}
