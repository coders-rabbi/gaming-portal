import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/games/PageHeader';
import { SearchResults, SearchResultsSkeleton } from '@/components/games/SearchResults';
import { NO_INDEX, pageMetadata } from '@/lib/seo';

// Search result pages are thin duplicates of the game pages, so keep them out of search engines.
export const metadata: Metadata = {
  ...pageMetadata({ title: 'Search Games', description: 'Search every KiduLand game.', path: '/search' }),
  robots: NO_INDEX,
};

export default function SearchPage() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <PageHeader
        icon={<Search className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.4} />}
        colors={['#8B5CF6', '#38BDF8']}
        title="Search"
        accent="Games"
        breadcrumb={[{ href: '/', label: 'Home' }]}
      />
      <Suspense fallback={<SearchResultsSkeleton />}>
        <SearchResults />
      </Suspense>
    </div>
  );
}
