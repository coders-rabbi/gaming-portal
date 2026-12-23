"use client";

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { MobileTabBar } from '@/components/shell/MobileTabBar';
import { PresencePing } from '@/components/shell/PresencePing';

/**
 * The public site's frame (sidebar, top bar, footer, phone tab bar). The admin
 * area (/admin-login, /admin/...) has its own frame, so there the page is shown bare.
 */
export function SiteChrome({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/admin-login' || pathname === '/admin' || pathname.startsWith('/admin/')) return children;

  return (
    <>
      <Sidebar />
      <div className="flex min-h-screen flex-col md:pl-[76px] lg:pl-[232px]">
        <TopBar />
        <main id="main" className="flex-1 min-w-0">
          {children}
        </main>
        {footer}
      </div>
      <MobileTabBar />
      <PresencePing />
    </>
  );
}
