import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Gamepad2, LayoutGrid } from 'lucide-react';
import { getCatalog, getCatalogCategory, getCatalogGames } from '@/lib/catalog';
import { CollectionView } from '@/components/games/CollectionView';
import { GenreTiles } from '@/components/games/GenreTiles';
import { PageHeader } from '@/components/games/PageHeader';
import { SectionHeader } from '@/components/games/SectionHeader';
import { GENRE_ICONS } from '@/components/games/icons';
import { GENRES } from '@/data/collections';
import { genresWithGames, newGameKeys } from '@/lib/collections';
import { libraryCategoryHref, libraryGameHref, type LibraryCategory } from '@/types/gameLibrary';
import { JsonLd } from '@/components/seo/JsonLd';
import { CATEGORY_SEO, breadcrumbJsonLd, itemListJsonLd, pageMetadata } from '@/lib/seo';

type Params = Promise<{ slug: string }>;

/** Title and description of a category page; override in CATEGORY_SEO (lib/seo.ts). */
function categorySeo(category: LibraryCategory) {
  const override = CATEGORY_SEO[category.slug];
  return {
    title: override?.title ?? `${category.name} Games`,
    description:
      override?.description ??
      category.description ??
      `Play free ${category.name.toLowerCase()} games for kids on KiduLand: ${category.games
        .map((g) => g.title)
        .join(', ')}.`,
    image: override?.image,
  };
}

export function generateStaticParams() {
  return getCatalog().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCatalogCategory(slug);
  if (!category) return {};
  return pageMetadata({ ...categorySeo(category), path: libraryCategoryHref(category.slug) });
}

export default async function CategoryDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const category = getCatalogCategory(slug);
  if (!category) notFound();

  const allGames = getCatalogGames();
  const newKeys = [...newGameKeys(allGames)];
  // A folder category may share its look with a genre tile (Racing, Educational)
  const genre = GENRES.find((g) => g.categorySlug === category.slug);
  const Icon = genre ? GENRE_ICONS[genre.icon] : Gamepad2;
  const seo = categorySeo(category);
  const otherGenres = genresWithGames(allGames)
    .filter((g) => g.genre.categorySlug !== category.slug)
    .map(({ genre: g, games }) => ({ genre: g, count: games.length }));

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Categories', path: '/categories' },
            { name: category.name, path: libraryCategoryHref(category.slug) },
          ]),
          itemListJsonLd(
            seo.title,
            libraryCategoryHref(category.slug),
            category.games.map((g) => ({ name: g.title, path: libraryGameHref(g) })),
          ),
        ]}
      />

      <PageHeader
        icon={<Icon className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />}
        colors={genre?.colors}
        title={category.name}
        accent="Games"
        count={category.games.length}
        description={category.description ?? seo.description}
        breadcrumb={[
          { href: '/', label: 'Home' },
          { href: '/categories', label: 'Categories' },
        ]}
      />

      <CollectionView games={category.games} newKeys={newKeys} excludeGenre={genre?.slug} />

      {otherGenres.length > 0 && (
        <section aria-labelledby="more-categories-heading" className="mt-12">
          <SectionHeader
            id="more-categories-heading"
            icon={<LayoutGrid className="h-7 w-7 text-kl-violet" strokeWidth={2.4} />}
            title="More"
            accent="Categories"
            href="/categories"
          />
          <GenreTiles genres={otherGenres} />
        </section>
      )}
    </div>
  );
}
