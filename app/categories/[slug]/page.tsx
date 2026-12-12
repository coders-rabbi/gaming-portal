import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Gamepad2 } from 'lucide-react';
import { getGameLibrary, getLibraryCategory } from '@/lib/gameLibrary';
import { LibraryGameGrid } from '@/components/library/LibraryGameCard';
import { CategoryCard } from '@/components/portal/CategoryCard';
import {
  categoryAccent,
  gameCountLabel,
  libraryCategoryHref,
  libraryGameHref,
  type LibraryCategory,
} from '@/types/gameLibrary';
import { JsonLd } from '@/components/seo/JsonLd';
import { CATEGORY_SEO, breadcrumbJsonLd, itemListJsonLd, pageMetadata } from '@/lib/seo';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';

type Params = Promise<{ slug: string }>;

/** Title and description of a category page; override in CATEGORY_SEO (lib/seo.ts). */
function categorySeo(category: LibraryCategory) {
  const override = CATEGORY_SEO[category.slug];
  return {
    title: override?.title ?? `${category.name} Games`,
    description:
      override?.description ??
      category.description ??
      `Play free ${category.name.toLowerCase()} games for kids on BrightPlay: ${category.games
        .map((g) => g.title)
        .join(', ')}.`,
    image: override?.image,
  };
}

export function generateStaticParams() {
  return getGameLibrary().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const category = getLibraryCategory(slug);
  if (!category) return {};
  return pageMetadata({ ...categorySeo(category), path: libraryCategoryHref(category.slug) });
}

export default async function CategoryDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const category = getLibraryCategory(slug);
  if (!category) notFound();

  const otherCategories = getGameLibrary().filter((c) => c.slug !== category.slug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Categories', path: '/categories' },
            { name: category.name, path: libraryCategoryHref(category.slug) },
          ]),
          itemListJsonLd(
            categorySeo(category).title,
            libraryCategoryHref(category.slug),
            category.games.map((g) => ({ name: g.title, path: libraryGameHref(g) })),
          ),
        ]}
      />
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-subtle hover:text-link transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>All Categories</span>
      </Link>

      <section className="bg-surface rounded-2xl border border-line p-6 sm:p-8 shadow-[0_2px_12px_rgba(23,37,84,0.04)] mb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-3 min-w-0">
            <p className="text-xs font-semibold text-link">Category Collection</p>
            <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-ink break-words">
              {category.name}
            </h1>
            {category.description && (
              <p className="text-sm sm:text-base text-subtle leading-relaxed max-w-2xl">{category.description}</p>
            )}
          </div>
          <div className={`w-full sm:w-auto sm:min-w-[220px] rounded-2xl border border-line p-5 flex items-center gap-4 shrink-0 ${categoryAccent(category.slug)}`}>
            <div className="w-14 h-14 rounded-xl bg-surface shadow-xs flex items-center justify-center shrink-0">
              <Gamepad2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-ink tabular-nums">{category.games.length}</p>
              <p className="text-xs font-medium text-subtle">
                {category.games.length === 1 ? 'Playable game' : 'Playable games'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label={`${category.name} games`} className="mb-12">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-heading text-2xl font-bold text-ink">Games in {category.name}</h2>
          <span className="text-xs sm:text-sm text-subtle font-mono tabular-nums">
            {gameCountLabel(category.games.length)}
          </span>
        </div>
        <LibraryGameGrid games={category.games} priorityCount={4} showCategory={false} ads={3} />
      </section>

      <AdvertisementPlaceholder variant="banner" />

      {otherCategories.length > 0 && (
        <section aria-label="Other categories" className="mt-12">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink mb-5">Other Categories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {otherCategories.map((c, idx) => (
              <CategoryCard key={c.slug} category={c} index={idx} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
