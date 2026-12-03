"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Compass, Gamepad2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

const MOBILE_NAV_LINKS = [
  { href: '/games', label: 'All Games', icon: Gamepad2 },
  { href: '/categories', label: 'Categories', icon: Compass },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation menu"
            className="md:hidden h-10 w-10 text-white hover:bg-white/10 hover:text-white"
          />
        }
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px] sm:w-[340px] bg-[#121F4A] p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-white/10 text-left">
          <SheetTitle className="font-heading text-xl font-bold tracking-tight text-white">
            Bright<span className="text-[#55C8F5]">Play</span>
          </SheetTitle>
        </SheetHeader>

        <nav aria-label="Mobile navigation" className="p-5 flex flex-col gap-1">
          {MOBILE_NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#243670] text-[#55C8F5]'
                    : 'text-white hover:bg-[#1B2B5E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
