/**
 * The game library as the portal shows it: games discovered on disk
 * (lib/gameLibrary.ts) plus display titles/descriptions from lib/seo.ts and the
 * curated genres, subjects and dates from data/collections.ts.
 *
 * Discovery itself is unchanged; this only decorates its results.
 * Server-only (it reads the file system through getGameLibrary).
 */
import { cache } from 'react';
import { getGameLibrary } from '@/lib/gameLibrary';
import { withCollections } from '@/lib/collections';
import { GAME_SEO } from '@/lib/seo';
import { gameKey, type LibraryCategory, type LibraryGame } from '@/types/gameLibrary';

function decorate(game: LibraryGame): LibraryGame {
  const seo = GAME_SEO[gameKey(game)];
  return withCollections({
    ...game,
    title: seo?.title ?? game.title,
    description: game.description ?? seo?.description,
  });
}

export const getCatalog = cache((): LibraryCategory[] =>
  getGameLibrary().map((category) => ({ ...category, games: category.games.map(decorate) })),
);

export function getCatalogGames(): LibraryGame[] {
  return getCatalog().flatMap((c) => c.games);
}

export function getCatalogCategory(slug: string): LibraryCategory | undefined {
  return getCatalog().find((c) => c.slug === slug);
}

export function getCatalogGame(categorySlug: string, gameSlug: string): LibraryGame | undefined {
  return getCatalogCategory(categorySlug)?.games.find((g) => g.slug === gameSlug);
}
