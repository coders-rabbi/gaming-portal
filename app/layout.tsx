import type { Metadata, Viewport } from 'next';
import { Nunito, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { PortalProvider } from '@/components/portal/PortalProvider';
import { Footer } from '@/components/portal/Footer';
import { LibraryProvider } from '@/components/library/LibraryProvider';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { MobileTabBar } from '@/components/shell/MobileTabBar';
import { getCatalog } from '@/lib/catalog';
import { SITE_CONFIG, SITE_URL, pageMetadata } from '@/lib/seo';
import { GoogleAnalytics } from "@next/third-parties/google";

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

// Site-wide defaults. Change the values in lib/seo.ts, not here.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata({ description: SITE_CONFIG.description, path: '/' }),
  title: { default: SITE_CONFIG.defaultTitle, template: SITE_CONFIG.titleTemplate },
  // No site-wide canonical: each page sets its own.
  alternates: undefined,
  applicationName: SITE_CONFIG.name,
  // Pages are indexed by default; this only allows big picture previews in Google.
  robots: { 'max-image-preview': 'large' },
  verification: {
    google: SITE_CONFIG.googleSiteVerification || undefined,
    other: SITE_CONFIG.bingSiteVerification
      ? { 'msvalidate.01': SITE_CONFIG.bingSiteVerification }
      : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: SITE_CONFIG.themeColor,
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  return (
    <html lang="en" suppressHydrationWarning className={`${spaceGrotesk.variable} ${nunito.variable}`}>
      <body suppressHydrationWarning className="relative isolate min-h-screen bg-page text-ink">
        <div className="kl-ambient pointer-events-none fixed inset-0 -z-10" aria-hidden="true" />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-kl-violet focus:px-4 focus:py-2 focus:font-bold focus:text-white"
        >
          Skip to games
        </a>
        <LibraryProvider categories={getCatalog()}>
          <PortalProvider>
            <Sidebar />
            <div className="flex min-h-screen flex-col md:pl-[76px] lg:pl-[232px]">
              <TopBar />
              <main id="main" className="flex-1 min-w-0">
                {children}
              </main>
              <Footer />
            </div>
            <MobileTabBar />
          </PortalProvider>
        </LibraryProvider>
        {gaId && <GoogleAnalytics gaId={gaId} />}
      </body>
    </html>
  );
}
