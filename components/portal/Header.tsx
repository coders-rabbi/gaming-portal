"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard } from 'lucide-react';
import { SearchBar } from '@/components/portal/SearchBar';
import { MobileNavigation } from '@/components/portal/MobileNavigation';

const DESKTOP_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/games', label: 'All Games' },
  { href: '/new-games', label: 'New Games' },
  { href: '/categories', label: 'Categories' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchValue, setSearchValue] = useState('');

  const handleHeaderSearch = (value: string) => {
    if (value) {
      router.push(`/games?q=${encodeURIComponent(value)}`);
    } else {
      router.push('/games');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="font-heading text-xl sm:text-[22px] font-bold tracking-tight text-[#172554] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3563E9] rounded-md px-1"
        >
          Bright<span className="text-[#3563E9]">Play</span>
        </Link>

        {/* Primary Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6">
          {DESKTOP_LINKS.map((link) => {
            const isActive =
              link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#3563E9]'
                    : 'text-[#172554]/80 hover:text-[#3563E9]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#3563E9] rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Search & Auth Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden md:block w-48 xl:w-64">
            <SearchBar
              value={searchValue}
              onChange={setSearchValue}
              onSubmit={handleHeaderSearch}
              placeholder="Search games..."
              compact
            />
          </div>

          <Link
            href="/dashboard"
            aria-label="Learner dashboard"
            title="My Dashboard"
            className="hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-lg text-[#64748B] hover:text-[#3563E9] hover:bg-[#E8F1FF] transition-colors shrink-0"
          >
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
          </Link>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg text-sm font-semibold text-[#172554] hover:bg-[#EEF3FC] transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#3563E9] text-white text-sm font-semibold hover:bg-[#2851CC] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              Sign Up
            </Link>
          </div>

          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
