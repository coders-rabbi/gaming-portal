import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getGameLibrary } from '@/lib/gameLibrary';
import { LibraryBrowser, LibraryBrowserWithUrl } from '@/components/library/LibraryBrowser';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';

export const metadata: Metadata = {
  title: 'All Games — BrightPlay',
  description: 'Search and play every BrightPlay game, grouped by category.',
};

export default function AllGamesPage() {
  const categories = getGameLibrary();
  const gameCount = categories.reduce((sum, c) => sum + c.games.length, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-ink">All Games</h1>
        <p className="mt-2 text-sm sm:text-base text-subtle max-w-2xl">
          <span className="font-mono tabular-nums text-ink font-semibold">{gameCount}</span>{' '}
          {gameCount === 1 ? 'game' : 'games'} across{' '}
          <span className="font-mono tabular-nums text-ink font-semibold">{categories.length}</span>{' '}
          {categories.length === 1 ? 'category' : 'categories'}, ready to play right in your browser.
        </p>
      </div>

      {/* useSearchParams needs a Suspense boundary; the fallback is the same browser without URL sync */}
      <Suspense fallback={<LibraryBrowser categories={categories} />}>
        <LibraryBrowserWithUrl categories={categories} />
      </Suspense>

      <div className="mt-12">
        <AdvertisementPlaceholder variant="banner" />
      </div>
    </div>
  );
}
