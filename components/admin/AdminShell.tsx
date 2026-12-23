"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Clapperboard, ExternalLink, FileText, Gamepad2, LayoutDashboard, LogOut, Menu, Settings } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/game', label: 'Game', icon: Gamepad2 },
  { href: '/admin/course', label: 'Course', icon: Clapperboard },
  { href: '/admin/web-content', label: 'Web content', icon: FileText },
  { href: '/admin/setting', label: 'Setting', icon: Settings },
];

/** Frame of every signed-in admin page: sidebar on desktop, a slide-out menu on phones. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:pl-[256px]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col border-r border-white/[0.06] bg-shell lg:flex">
        <AdminNav />
      </aside>

      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-page/85 backdrop-blur-xl supports-[backdrop-filter]:bg-page/70">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open admin menu"
            className={`-ml-1 inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink hover:bg-white/[0.06] lg:hidden ${RING}`}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="lg:hidden">
            <AdminBrand />
          </span>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className={`hidden h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-subtle hover:bg-white/[0.06] hover:text-white sm:inline-flex ${RING}`}
            >
              View site
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <AccountChip />
          </div>
        </div>
      </header>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[280px] max-w-[85vw] gap-0 border-white/[0.06] bg-shell p-0">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <AdminNav onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <main id="main" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}

function AdminBrand() {
  return (
    <Link href="/admin" className={`inline-flex items-center gap-2.5 rounded-xl ${RING}`}>
      <Image src="/brand/mark.webp" alt="" width={128} height={128} unoptimized className="h-9 w-9" />
      <span className="font-heading text-lg font-bold leading-none">
        <span className="text-kl-violet">Kidu</span>
        <span className="text-kl-orange">Land</span>
      </span>
      <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-subtle">
        Admin
      </span>
    </Link>
  );
}

function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { admin, logOut } = useAdminAuth();
  const router = useRouter();

  const handleLogOut = async () => {
    await logOut();
    onNavigate?.();
    router.replace('/admin-login');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <AdminBrand />
      </div>

      <nav aria-label="Admin navigation" className="no-scrollbar flex-1 overflow-y-auto px-3.5 pb-4 pt-3">
        <ul className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            // The dashboard is a prefix of every other page, so it matches exactly
            const active = href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-bold transition-colors ${RING} ${
                    active
                      ? 'bg-gradient-to-r from-kl-violet to-[#7C4DEB] text-white shadow-[0_8px_22px_-8px_rgba(139,92,246,0.8)]'
                      : 'text-[#CBD2E1] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-white/[0.06] p-4">
        {admin && (
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
            <Initials name={admin.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{admin.name}</p>
              <p className="truncate text-xs text-subtle">{admin.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogOut}
              aria-label="Log out"
              title="Log out"
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-subtle hover:bg-danger/15 hover:text-danger ${RING}`}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AccountChip() {
  const { admin } = useAdminAuth();
  if (!admin) return null;
  return (
    <span className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 sm:pr-3 sm:ring-1 sm:ring-white/[0.08]">
      <Initials name={admin.name} small />
      <span className="hidden max-w-[160px] truncate text-sm font-bold text-ink sm:inline">{admin.name}</span>
    </span>
  );
}

function Initials({ name, small = false }: { name: string; small?: boolean }) {
  const letters =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'A';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-kl-violet to-kl-sky font-heading font-bold text-white ${
        small ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm'
      }`}
    >
      {letters}
    </span>
  );
}
