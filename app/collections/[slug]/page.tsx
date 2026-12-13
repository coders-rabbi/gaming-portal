import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Flame, LayoutGrid, Sparkles } from 'lucide-react';
import { getCatalogGames } from '@/lib/catalog';
import { CollectionView } from '@/components/games/CollectionView';
import { GenreTiles } from '@/components/games/GenreTiles';
import { PageHeader } from '@/components/games/PageHeader';
import { SectionHeader } from '@/components/games/SectionHeader';
import { GENRE_ICONS } from '@/components/games/icons';
import { GENRES } from '@/data/collections';
import {
  genreGames,
  genresWithGames,
  getGenre,
  newGameKeys,
  newestGames,
  popularGames,
} from '@/lib/collections';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, itemListJsonLd, pageMetadata } from '@/lib/seo';
import { libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

type Params = Promise<{ slug: string }>;

interface Collection {
  title: string;
  accent: string;
  description: string;
  icon: React.ReactNode;
  colors: [string, string];
  games: LibraryGame[];
  /** Genre whose own chip is pointless on this page. */
  genreSlug?: string;
  sort: 'featured' | 'newest';
}

/**
 * /collections/popular, /collections/new and one page per genre that is not a
 * folder category (folder-backed genres such as Racing live at /categories/<slug>).
 */
function getCollection(slug: string): Collection | undefined {
  const games = getCatalogGames();
  if (slug === 'popular') {
    const popular = popularGames(games);
    const rest = games.filter((g) => !popular.includes(g));
    return {
      title: 'Popular',
      accent: 'Games',
      description: 'Hand-picked games to start with, then everything else in the library.',
      icon: <Flame className="h-7 w-7 sm:h-8 sm:w-8 fill-white/30" strokeWidth={2.2} />,
      colors: ['#FB923C', '#C2410C'],
      games: [...popular, ...rest],
      sort: 'featured',
    };
  }
  if (slug === 'new') {
    return {
      title: 'New',
      accent: 'Games',
      description: 'The latest games added to KiduLand.',
      icon: <Sparkles className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />,
      colors: ['#FACC15', '#CA8A04'],
      games: newestGames(games),
      sort: 'newest',
    };
  }
  const genre = getGenre(slug);
  if (!genre || genre.categorySlug) return undefined;
  const list = genreGames(games, genre);
  if (list.length === 0) return undefined;
  const Icon = GENRE_ICONS[genre.icon];
  return {
    title: genre.name.replace(/ Games$/, ''),
    accent: 'Games',
    description: genre.description,
    icon: <Icon className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />,
    colors: genre.colors,
    games: list,
    genreSlug: genre.slug,
    sort: 'featured',
  };
}

export function generateStaticParams() {
  const games = getCatalogGames();
  return [
    { slug: 'popular' },
    { slug: 'new' },
    ...GENRES.filter((g) => !g.categorySlug && genreGames(games, g).length > 0).map((g) => ({ slug: g.slug })),
  ];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const collection = getCollection(slug);
  if (!collection) return {};
  return pageMetadata({
    title: `${collection.title} ${collection.accent}`,
    description: `${collection.description} Free ${collection.title.toLowerCase()} games for kids: ${collection.games
      .slice(0, 8)
      .map((g) => g.title)
      .join(', ')}.`,
    path: `/collections/${slug}`,
  });
}

export default async function CollectionPage({ params }: { params: Params }) {
  const { slug } = await params;
  const collection = getCollection(slug);
  if (!collection) notFound();

  const allGames = getCatalogGames();
  const newKeys = [...newGameKeys(allGames)];
  const name = `${collection.title} ${collection.accent}`;
  const otherGenres = genresWithGames(allGames)
    .filter((g) => g.genre.slug !== collection.genreSlug)
    .map(({ genre, games }) => ({ genre, count: games.length }));

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name, path: `/collections/${slug}` },
          ]),
          itemListJsonLd(
            name,
            `/collections/${slug}`,
            collection.games.map((g) => ({ name: g.title, path: libraryGameHref(g) })),
          ),
        ]}
      />

      <PageHeader
        icon={collection.icon}
        colors={collection.colors}
        title={collection.title}
        accent={collection.accent}
        count={collection.games.length}
        description={collection.description}
        breadcrumb={[{ href: '/', label: 'Home' }]}
      />

      <CollectionView
        games={collection.games}
        newKeys={newKeys}
        excludeGenre={collection.genreSlug}
        initialSort={collection.sort}
        showGenre={!collection.genreSlug}
      />

      {otherGenres.length > 0 && (
        <section aria-labelledby="collection-categories-heading" className="mt-12">
          <SectionHeader
            id="collection-categories-heading"
            icon={<LayoutGrid className="h-7 w-7 text-kl-violet" strokeWidth={2.4} />}
            title="Explore"
            accent="Categories"
            href="/categories"
          />
          <GenreTiles genres={otherGenres} />
        </section>
      )}
    </div>
  );
}
