/** Games discovered on disk under public/games/<category>/<game>/index.html. */
export interface LibraryGame {
  slug: string;
  /** Original folder name on disk. */
  folder: string;
  title: string;
  description?: string;
  categorySlug: string;
  categoryName: string;
  /** Public URL of the game's index.html, loaded in an iframe. */
  playUrl: string;
  /** Public URL of a detected thumbnail; undefined means use the default thumbnail. */
  thumbnailUrl?: string;
  orientation?: 'portrait' | 'landscape';
  howToPlay: string[];
  tags: string[];
  order?: number;
  /** Genre slugs (see data/collections.ts); filled in by lib/catalog.ts. */
  genres?: string[];
  /** Learning subject slugs (see data/collections.ts); filled in by lib/catalog.ts. */
  subjects?: string[];
  /** ISO date the game joined KiduLand; undefined means "just added". */
  addedAt?: string;
}

export interface LibraryCategory {
  slug: string;
  folder: string;
  name: string;
  description?: string;
  order?: number;
  games: LibraryGame[];
}

/** Unique id of a game across categories; used for favorites and recent plays. */
export function gameKey(game: Pick<LibraryGame, 'categorySlug' | 'slug'>): string {
  return `${game.categorySlug}/${game.slug}`;
}

export function libraryGameHref(game: Pick<LibraryGame, 'categorySlug' | 'slug'>): string {
  return `/games/${game.categorySlug}/${game.slug}`;
}

export function libraryCategoryHref(slug: string): string {
  return `/categories/${slug}`;
}

/** Icon tile colours, picked per category from its slug so each keeps the same colour. */
const CATEGORY_ACCENTS = [
  'bg-[#3563E9]/25 text-[#8FAAFF] light:text-[#2851CC]',
  'bg-[#55C8F5]/15 text-[#7DD3FC] light:text-[#0369A1]',
  'bg-[#FFD54F]/25 text-[#FFD54F] light:text-[#B45309]',
  'bg-[#48C78E]/15 text-[#6EE7A8] light:text-[#15803D]',
  'bg-[#8B5CF6]/20 text-[#C4B5FD] light:text-[#6D28D9]',
];

export function categoryAccent(slug: string): string {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) | 0;
  return CATEGORY_ACCENTS[Math.abs(h) % CATEGORY_ACCENTS.length];
}

export function gameCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'game' : 'games'}`;
}
