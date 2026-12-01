"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Compass, Gamepad2, Home, LayoutDashboard, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { SearchBar } from '@/components/portal/SearchBar';

const MOBILE_NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/games', label: 'All Games', icon: Gamepad2 },
  { href: '/new-games', label: 'New Games', icon: Sparkles },
  { href: '/categories', label: 'Categories', icon: Compass },
  { href: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const pathname = usePathname();
  const router = useRouter();

  const handleSearch = (value: string) => {
    setOpen(false);
    if (value) {
      router.push(`/games?q=${encodeURIComponent(value)}`);
    } else {
      router.push('/games');
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation menu"
            className="lg:hidden h-10 w-10 text-[#172554] hover:bg-[#E8F1FF]"
          />
        }
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px] sm:w-[340px] bg-white p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-[#E2E8F0] text-left">
          <SheetTitle className="font-heading text-xl font-bold tracking-tight text-[#172554]">
            Bright<span className="text-[#3563E9]">Play</span>
          </SheetTitle>
        </SheetHeader>

        <div className="p-5 flex-1 flex flex-col gap-5 overflow-y-auto">
          <SearchBar
            value={query}
            onChange={setQuery}
            onSubmit={handleSearch}
            placeholder="Search games..."
            compact
          />

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {MOBILE_NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#E8F1FF] text-[#3563E9]'
                      : 'text-[#172554] hover:bg-[#F5F8FF]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto pt-4 border-t border-[#E2E8F0] grid grid-cols-2 gap-2.5">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center h-11 px-4 rounded-xl border border-[#DCE5F2] bg-white text-sm font-semibold text-[#172554] hover:bg-[#F5F8FF] transition-colors"
            >
              Login
            </Link>
            <Link
              href="/signup"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center h-11 px-4 rounded-xl bg-[#3563E9] text-sm font-semibold text-white hover:bg-[#2851CC] transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
