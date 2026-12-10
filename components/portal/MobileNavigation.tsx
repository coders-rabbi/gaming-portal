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
import { useLibrary } from '@/components/library/LibraryProvider';
import { libraryCategoryHref } from '@/types/gameLibrary';

const MOBILE_NAV_LINKS = [
  { href: '/games', label: 'All Games', icon: Gamepad2 },
  { href: '/categories', label: 'Categories', icon: Compass },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { categories } = useLibrary();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation menu"
            className="lg:hidden h-10 w-10 text-white hover:bg-white/10 hover:text-white"
          />
        }
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px] sm:w-[340px] bg-surface p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-line text-left">
          <SheetTitle className="font-heading text-xl font-bold tracking-tight text-ink">
            Bright<span className="text-link">Play</span>
          </SheetTitle>
        </SheetHeader>

        <nav aria-label="Mobile navigation" className="p-5 flex flex-col gap-1">
          {MOBILE_NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/categories' ? pathname === item.href : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-soft-2 text-link'
                    : 'text-ink hover:bg-soft'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {categories.length > 0 && <div className="my-2 h-px bg-line" aria-hidden="true" />}

          {categories.map((category) => {
            const href = libraryCategoryHref(category.slug);
            const isActive = pathname === href;

            return (
              <Link
                key={category.slug}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  isActive ? 'bg-soft-2 text-link' : 'text-ink hover:bg-soft'
                }`}
              >
                <span>{category.name}</span>
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
