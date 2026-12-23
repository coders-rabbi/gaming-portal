/**
 * Server-side game discovery.
 *
 * Scans `public/games/` on the file system:
 *   public/games/<category folder>/<game folder>/index.html
 *
 * - Every first-level folder is a category.
 * - Every subfolder of a category that contains an `index.html` is a game.
 * - Names come from folder names, unless an optional metadata file overrides them:
 *     <category>/category.json  -> { "name", "description", "order" }
 *     <game>/game.json (or meta.json / metadata.json)
 *        -> { "title", "description", "thumbnail", "orientation", "howToPlay", "tags", "order" }
 * - A thumbnail is picked up automatically when the game folder (or its assets/, images/,
 *   img/ subfolder) has a file named thumbnail / thumb / cover / preview / screenshot / poster
 *   with an image extension.
 *
 * Nothing here is hardcoded: adding a folder adds a category or game after the next
 * build (or immediately on refresh in development).
 *
 * Only import this from server components / route files: it uses `fs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import type { LibraryCategory, LibraryGame } from '@/types/gameLibrary';

const GAMES_DIR = path.join(process.cwd(), 'public', 'games');
const PUBLIC_BASE = '/games';

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg'];
const THUMBNAIL_NAMES = ['thumbnail', 'thumb', 'cover', 'preview', 'screenshot', 'poster'];
const THUMBNAIL_DIRS = ['', 'assets', 'images', 'img'];
const GAME_META_FILES = ['game.json', 'meta.json', 'metadata.json'];
const CATEGORY_META_FILES = ['category.json', 'meta.json', 'metadata.json'];

/* ------------------------------------------------------------------ helpers */

function isVisibleDir(entry: fs.Dirent): boolean {
  return (
    entry.isDirectory() &&
    !entry.name.startsWith('.') &&
    !entry.name.startsWith('_') &&
    entry.name !== 'node_modules'
  );
}

function listEntries(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

/** Find a file in `dir` by name, ignoring case; returns the real file name. */
function findFile(entries: fs.Dirent[], wanted: string): string | undefined {
  const lower = wanted.toLowerCase();
  return entries.find((e) => e.isFile() && e.name.toLowerCase() === lower)?.name;
}

function readJson(filePath: string): Record<string, unknown> | undefined {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

function readMeta(dir: string, entries: fs.Dirent[], candidates: string[]) {
  for (const name of candidates) {
    const found = findFile(entries, name);
    if (found) {
      const data = readJson(path.join(dir, found));
      if (data) return data;
    }
  }
  return {};
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function strList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && v.trim() !== '').map((v) => v.trim())
    : [];
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** URL-safe slug from a folder name. */
export function slugify(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || encodeURIComponent(name.toLowerCase());
}

/** "bike-racing" -> "Bike Racing", "spaceShooter_3d" -> "Space Shooter 3D". */
export function titleFromFolder(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[-_.\s]+/)
    .filter(Boolean)
    .map((word) =>
      /^\d+d$/i.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');
}

/** Public URL for a path inside a game folder, with each segment encoded. */
function publicUrl(...segments: string[]): string {
  return [PUBLIC_BASE, ...segments.flatMap((s) => s.split(/[\\/]/)).filter(Boolean).map(encodeURIComponent)].join('/');
}

/** Make slugs unique within one list (two folders could slugify the same). */
function uniqueSlug(base: string, taken: Set<string>): string {
  let slug = base;
  let n = 2;
  while (taken.has(slug)) slug = `${base}-${n++}`;
  taken.add(slug);
  return slug;
}

function findThumbnail(
  gameDir: string,
  categoryFolder: string,
  gameFolder: string,
  metaThumb: string | undefined,
): string | undefined {
  if (metaThumb) {
    if (/^(https?:)?\/\//i.test(metaThumb) || metaThumb.startsWith('/')) return metaThumb;
    if (fs.existsSync(path.join(gameDir, metaThumb))) {
      return publicUrl(categoryFolder, gameFolder, metaThumb);
    }
  }

  for (const sub of THUMBNAIL_DIRS) {
    // turbopackIgnore: gameDir is always inside public/games, but the tracer cannot
    // see that through this parameter and would otherwise pull the whole project in.
    const entries = sub ? listEntries(path.join(/*turbopackIgnore: true*/ gameDir, sub)) : listEntries(gameDir);
    for (const base of THUMBNAIL_NAMES) {
      const match = entries.find((e) => {
        if (!e.isFile()) return false;
        const ext = path.extname(e.name).toLowerCase();
        return (
          IMAGE_EXTENSIONS.includes(ext) &&
          path.basename(e.name, path.extname(e.name)).toLowerCase() === base
        );
      });
      if (match) return publicUrl(categoryFolder, gameFolder, sub, match.name);
    }
  }
  return undefined;
}

/* --------------------------------------------------------------- discovery */

function scanCategory(categoryFolder: string, categorySlug: string): {
  name: string;
  description?: string;
  order?: number;
  games: LibraryGame[];
} {
  const categoryDir = path.join(GAMES_DIR, categoryFolder);
  const entries = listEntries(categoryDir);
  const meta = readMeta(categoryDir, entries, CATEGORY_META_FILES);
  const name = str(meta.name) ?? str(meta.title) ?? titleFromFolder(categoryFolder);

  const taken = new Set<string>();
  const games: LibraryGame[] = [];

  for (const entry of entries.filter(isVisibleDir).sort((a, b) => a.name.localeCompare(b.name))) {
    const gameFolder = entry.name;
    const gameDir = path.join(categoryDir, gameFolder);
    const gameEntries = listEntries(gameDir);
    const indexFile = findFile(gameEntries, 'index.html');
    if (!indexFile) continue; // not a playable game

    const gameMeta = readMeta(gameDir, gameEntries, GAME_META_FILES);
    const orientation = str(gameMeta.orientation);

    games.push({
      slug: uniqueSlug(slugify(gameFolder), taken),
      folder: gameFolder,
      title: str(gameMeta.title) ?? str(gameMeta.name) ?? titleFromFolder(gameFolder),
      description: str(gameMeta.description),
      categorySlug,
      categoryName: name,
      playUrl: publicUrl(categoryFolder, gameFolder, indexFile),
      thumbnailUrl: findThumbnail(gameDir, categoryFolder, gameFolder, str(gameMeta.thumbnail)),
      orientation:
        orientation === 'portrait' || orientation === 'landscape' ? orientation : undefined,
      howToPlay: strList(gameMeta.howToPlay),
      tags: strList(gameMeta.tags),
      order: num(gameMeta.order),
    });
  }

  games.sort(
    (a, b) =>
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      a.title.localeCompare(b.title),
  );

  return { name, description: str(meta.description), order: num(meta.order), games };
}

/**
 * All categories that contain at least one playable game.
 * Cached per request; re-scanned on every request in dev and once per build in production.
 */
export const getGameLibrary = cache((): LibraryCategory[] => {
  const taken = new Set<string>();
  const categories: LibraryCategory[] = [];

  for (const entry of listEntries(GAMES_DIR).filter(isVisibleDir)) {
    const slug = uniqueSlug(slugify(entry.name), taken);
    const { name, description, order, games } = scanCategory(entry.name, slug);
    if (games.length === 0) continue;
    categories.push({ slug, folder: entry.name, name, description, order, games });
  }

  return categories.sort(
    (a, b) =>
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      a.name.localeCompare(b.name),
  );
});

export function getLibraryCategory(slug: string): LibraryCategory | undefined {
  return getGameLibrary().find((c) => c.slug === slug);
}

export function getLibraryGame(
  categorySlug: string,
  gameSlug: string,
): LibraryGame | undefined {
  return getLibraryCategory(categorySlug)?.games.find((g) => g.slug === gameSlug);
}

export function getAllLibraryGames(): LibraryGame[] {
  return getGameLibrary().flatMap((c) => c.games);
}
