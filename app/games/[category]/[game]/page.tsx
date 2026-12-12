import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllLibraryGames, getGameLibrary, getLibraryGame } from '@/lib/gameLibrary';
import { LibraryGamePlayer } from '@/components/library/LibraryGamePlayer';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  GAME_SEO,
  SITE_CONFIG,
  SITE_URL,
  absoluteUrl,
  breadcrumbJsonLd,
  pageMetadata,
  shareableImage,
} from '@/lib/seo';
import { gameKey, libraryCategoryHref, libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

type Params = Promise<{ category: string; game: string }>;

/** Title, description and share picture of a game; override in GAME_SEO (lib/seo.ts). */
function gameSeo(game: LibraryGame) {
  const override = GAME_SEO[gameKey(game)];
  const name = override?.title ?? game.title;
  return {
    name,
    title: `${name} — Play Free Online`,
    description:
      override?.description ??
      game.description ??
      `Play ${name} free in your browser. A ${game.categoryName.toLowerCase()} game for kids on BrightPlay.`,
    image: override?.image ?? shareableImage(game.thumbnailUrl),
  };
}

export function generateStaticParams() {
  return getGameLibrary().flatMap((c) => c.games.map((g) => ({ category: c.slug, game: g.slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category, game: slug } = await params;
  const game = getLibraryGame(category, slug);
  if (!game) return {};
  const { title, description, image } = gameSeo(game);
  return pageMetadata({
    title,
    description,
    image,
    path: libraryGameHref(game),
    keywords: game.tags.length ? [game.title, ...game.tags] : undefined,
  });
}

export default async function LibraryGamePage({ params }: { params: Params }) {
  const { category, game: slug } = await params;
  const game = getLibraryGame(category, slug);
  if (!game) notFound();

  // Same-category games first, then the rest of the library.
  const others = getAllLibraryGames().filter(
    (g) => !(g.categorySlug === game.categorySlug && g.slug === game.slug),
  );
  const moreGames = [
    ...others.filter((g) => g.categorySlug === game.categorySlug),
    ...others.filter((g) => g.categorySlug !== game.categorySlug),
  ].slice(0, 8);

  const seo = gameSeo(game);
  const path = libraryGameHref(game);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': ['VideoGame', 'WebApplication'],
      name: seo.name,
      description: seo.description,
      url: absoluteUrl(path),
      image: absoluteUrl(seo.image ?? game.thumbnailUrl ?? SITE_CONFIG.shareImage),
      genre: game.categoryName,
      applicationCategory: 'GameApplication',
      gamePlatform: 'Web browser',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 5, suggestedMaxAge: 15 },
      publisher: { '@type': 'Organization', name: SITE_CONFIG.name, url: SITE_URL },
    },
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: game.categoryName, path: libraryCategoryHref(game.categorySlug) },
      { name: seo.name, path },
    ]),
  ];

  // key: fresh player state (not playing, not expanded) for every game
  return (
    <>
      <JsonLd data={jsonLd} />
      <LibraryGamePlayer key={game.playUrl} game={game} moreGames={moreGames} />
    </>
  );
}
