import type { Metadata, Viewport } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono, Oswald } from 'next/font/google';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import { PortalProvider } from '@/components/portal/PortalProvider';
import { Header } from '@/components/portal/Header';
import { Footer } from '@/components/portal/Footer';
import { PinkBackdrop } from '@/components/portal/PinkBackdrop';
import { LibraryProvider } from '@/components/library/LibraryProvider';
import { getGameLibrary } from '@/lib/gameLibrary';
import { SITE_CONFIG, SITE_URL, pageMetadata } from '@/lib/seo';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-oswald',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-mono',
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
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${outfit.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${oswald.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning className="relative isolate min-h-screen flex flex-col bg-page text-ink">
        <PinkBackdrop />
        <LibraryProvider categories={getGameLibrary()}>
          <PortalProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </PortalProvider>
        </LibraryProvider>
      </body>
    </html>
  );
}
