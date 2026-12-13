import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Gamepad2 } from 'lucide-react';
import { getCatalog } from '@/lib/catalog';
import { LibraryBrowser, LibraryBrowserWithUrl } from '@/components/library/LibraryBrowser';
import { PageHeader } from '@/components/games/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { PAGE_SEO, itemListJsonLd, pageMetadata } from '@/lib/seo';
import { libraryGameHref } from '@/types/gameLibrary';

export const metadata: Metadata = pageMetadata({ ...PAGE_SEO.games, path: '/games' });

export default function AllGamesPage() {
  const categories = getCatalog();
  const gameCount = categories.reduce((sum, c) => sum + c.games.length, 0);

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={itemListJsonLd(
          PAGE_SEO.games.title,
          '/games',
          categories.flatMap((c) => c.games.map((g) => ({ name: g.title, path: libraryGameHref(g) }))),
        )}
      />
      <PageHeader
        icon={<Gamepad2 className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />}
        colors={['#38BDF8', '#1D4ED8']}
        title="All"
        accent="Games"
        count={gameCount}
        description={`across ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}, ready to play in your browser.`}
        breadcrumb={[{ href: '/', label: 'Home' }]}
      />

      {/* useSearchParams needs a Suspense boundary; the fallback is the same browser without URL sync */}
      <Suspense fallback={<LibraryBrowser categories={categories} />}>
        <LibraryBrowserWithUrl categories={categories} />
      </Suspense>
    </div>
  );
}
