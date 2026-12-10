import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono, Oswald } from 'next/font/google';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import { PortalProvider } from '@/components/portal/PortalProvider';
import { Header } from '@/components/portal/Header';
import { Footer } from '@/components/portal/Footer';
import { PinkBackdrop } from '@/components/portal/PinkBackdrop';
import { LibraryProvider } from '@/components/library/LibraryProvider';
import { getGameLibrary } from '@/lib/gameLibrary';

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

export const metadata: Metadata = {
  title: 'BrightPlay — Play for Fun with Learn',
  description:
    'A modern, playful, and safe educational gaming portal for children aged 5 to 15. Discover math, science, puzzle, word, memory, and strategy games designed to make learning fun.',
  openGraph: {
    title: 'BrightPlay — Play for Fun with Learn',
    description:
      'Discover exciting educational games, explore new challenges, and learn something new while having fun.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BrightPlay — Play for Fun with Learn',
    description:
      'Discover exciting educational games, explore new challenges, and learn something new while having fun.',
  },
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
