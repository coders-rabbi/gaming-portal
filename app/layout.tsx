import type { Metadata, Viewport } from 'next';
import { Baloo_Da_2, Nunito, Space_Grotesk } from 'next/font/google';
import localFont from 'next/font/local';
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

// English headings: rounded and playful.
const balooDa = Baloo_Da_2({
  subsets: ['latin'],
  variable: '--font-baloo-da',
  display: 'swap',
});

// Every Bangla letter on the site, headings included. The file is shared with
// the games (public/games/_shared/tiro-bangla.css). unicode-range limits it to
// Bangla, so English text keeps Nunito/Baloo. Tiro Bangla has one weight (400);
// bold Bangla is drawn bold by the browser.
const tiroBangla = localFont({
  src: '../public/games/_shared/fonts/tiro-bangla/tiro-bangla-bengali-400-normal.woff2',
  weight: '400',
  style: 'normal',
  variable: '--font-tiro-bangla',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0951-0952, U+0964-0965, U+0980-09FE, U+1CD0, U+1CD2, U+1CD5-1CD6, U+1CD8, U+1CE1, U+1CEA, U+1CED, U+1CF2, U+1CF5-1CF7, U+200C-200D, U+20B9, U+25CC, U+A8F1',
    },
  ],
});

// Numbers and code (font-mono).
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
    <html lang="en" suppressHydrationWarning className={`${balooDa.variable} ${tiroBangla.variable} ${nunito.variable} ${spaceGrotesk.variable}`}>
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
