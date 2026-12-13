/**
 * Pure helpers that build KiduLand's game collections from the discovered library.
 * Safe for both server and client components (no file system access).
 */
import {
  GAME_ADDED_AT,
  GAME_GENRES,
  GAME_SUBJECTS,
  GENRES,
  GENRE_SKILLS,
  POPULAR_GAMES,
  SUBJECTS,
  type Genre,
} from '@/data/collections';
import { gameKey, libraryCategoryHref, type LibraryGame } from '@/types/gameLibrary';

/** Adds genres, subjects and the added date to one discovered game. */
export function withCollections(game: LibraryGame): LibraryGame {
  const key = gameKey(game);
  const folderGenres = GENRES.filter((g) => g.categorySlug === game.categorySlug).map((g) => g.slug);
  return {
    ...game,
    genres: [...new Set([...folderGenres, ...(GAME_GENRES[key] ?? [])])],
    subjects: GAME_SUBJECTS[key] ?? [],
    addedAt: GAME_ADDED_AT[key],
  };
}

export function getGenre(slug: string): Genre | undefined {
  return GENRES.find((g) => g.slug === slug);
}

export function genreGames(games: LibraryGame[], genre: Genre): LibraryGame[] {
  return genre.categorySlug
    ? games.filter((g) => g.categorySlug === genre.categorySlug)
    : games.filter((g) => g.genres?.includes(genre.slug));
}

/** Genres that have at least one game, with their games. */
export function genresWithGames(games: LibraryGame[]) {
  return GENRES.map((genre) => ({ genre, games: genreGames(games, genre) })).filter(
    (entry) => entry.games.length > 0,
  );
}

/** Where a genre tile points: the real folder category when there is one. */
export function genreHref(genre: Genre): string {
  return genre.categorySlug ? libraryCategoryHref(genre.categorySlug) : `/collections/${genre.slug}`;
}

export function subjectGames(games: LibraryGame[], subjectSlug: string): LibraryGame[] {
  return games.filter((g) => g.subjects?.includes(subjectSlug));
}

export function subjectsWithGames(games: LibraryGame[]) {
  return SUBJECTS.filter((s) => subjectGames(games, s.slug).length > 0);
}

/** The editorial popular list, skipping keys that no longer match a game. */
export function popularGames(games: LibraryGame[]): LibraryGame[] {
  const byKey = new Map(games.map((g) => [gameKey(g), g]));
  return POPULAR_GAMES.map((key) => byKey.get(key)).filter((g): g is LibraryGame => !!g);
}

/** Newest first; games without a date are the newest of all. Ties keep library order. */
export function newestGames(games: LibraryGame[]): LibraryGame[] {
  return games
    .map((game, index) => ({ game, index }))
    .sort((a, b) => {
      const da = a.game.addedAt ?? '9999';
      const db = b.game.addedAt ?? '9999';
      return da === db ? a.index - b.index : db.localeCompare(da);
    })
    .map((entry) => entry.game);
}

/** The most recent "added" date in the library (undefined dates count as newest). */
function latestAddedDate(games: LibraryGame[]): string | undefined {
  let latest: string | undefined;
  for (const g of games) {
    const d = g.addedAt ?? '9999';
    if (!latest || d > latest) latest = d;
  }
  return latest;
}

/** Keys of the games in the newest batch — those get a "New" badge. */
export function newGameKeys(games: LibraryGame[]): Set<string> {
  const latest = latestAddedDate(games);
  // A badge on every game means nothing, so only badge when the batch is a minority.
  const newest = games.filter((g) => (g.addedAt ?? '9999') === latest);
  if (newest.length === 0 || newest.length > games.length / 2) return new Set();
  return new Set(newest.map(gameKey));
}

export type SortKey = 'featured' | 'newest' | 'az';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'az', label: 'A–Z' },
];

export function sortGames(games: LibraryGame[], sort: SortKey): LibraryGame[] {
  if (sort === 'newest') return newestGames(games);
  if (sort === 'az') return [...games].sort((a, b) => a.title.localeCompare(b.title));
  return games;
}

/** Skills a game practises, from its subjects first, then its genres. At most four. */
export function gameSkills(game: LibraryGame): string[] {
  const fromSubjects = (game.subjects ?? [])
    .map((slug) => SUBJECTS.find((s) => s.slug === slug)?.skill)
    .filter((s): s is string => !!s);
  const fromGenres = (game.genres ?? [])
    .map((slug) => GENRE_SKILLS[slug])
    .filter((s): s is string => !!s);
  return [...new Set([...fromSubjects, ...fromGenres])].slice(0, 4);
}

/** Search across title, folder, category, genre and subject names, tags and description. */
export function searchGames(games: LibraryGame[], query: string): LibraryGame[] {
  const normalize = (value: string) => value.toLowerCase().replace(/[-_]+/g, ' ');
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return games.filter((game) => {
    const genreNames = (game.genres ?? []).map((slug) => getGenre(slug)?.name ?? slug);
    const subjectNames = (game.subjects ?? []).map(
      (slug) => SUBJECTS.find((s) => s.slug === slug)?.name ?? slug,
    );
    const haystack = normalize(
      [
        game.title,
        game.folder,
        game.categoryName,
        ...genreNames,
        ...subjectNames,
        game.description ?? '',
        ...game.tags,
      ].join(' '),
    );
    // Latin words match from their start ("rac" finds Racing, not "character");
    // other scripts (e.g. Bangla) fall back to a plain substring match.
    const words = haystack.split(/[^\p{L}\p{N}]+/u);
    return tokens.every((token) =>
      /^[\x00-\x7F]+$/.test(token)
        ? words.some((word) => word.startsWith(token))
        : haystack.includes(token),
    );
  });
}

/** Related games: shared genres first, then the same category, then the rest. */
export function relatedGames(game: LibraryGame, games: LibraryGame[], limit = 12): LibraryGame[] {
  const key = gameKey(game);
  const genres = new Set(game.genres ?? []);
  return games
    .filter((g) => gameKey(g) !== key)
    .map((g, index) => {
      const shared = (g.genres ?? []).filter((s) => genres.has(s)).length;
      const score = shared * 2 + (g.categorySlug === game.categorySlug ? 1 : 0);
      return { g, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.g);
}
