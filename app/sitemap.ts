import type { MetadataRoute } from 'next';
import { getGameLibrary } from '@/lib/gameLibrary';
import { getCatalogGames } from '@/lib/catalog';
import { GENRES } from '@/data/collections';
import { genreGames } from '@/lib/collections';
import { SITEMAP_INFO_PAGES, absoluteUrl } from '@/lib/seo';
import { libraryCategoryHref, libraryGameHref } from '@/types/gameLibrary';

/** Served at /sitemap.xml. New game folders are added automatically on the next build. */
export default function sitemap(): MetadataRoute.Sitemap {
  const categories = getGameLibrary();
  const games = getCatalogGames();
  const genrePages = GENRES.filter((g) => !g.categorySlug && genreGames(games, g).length > 0);
  return [
    { url: absoluteUrl('/') },
    { url: absoluteUrl('/games') },
    { url: absoluteUrl('/categories') },
    { url: absoluteUrl('/collections/popular') },
    { url: absoluteUrl('/collections/new') },
    ...categories.map((c) => ({ url: absoluteUrl(libraryCategoryHref(c.slug)) })),
    ...genrePages.map((g) => ({ url: absoluteUrl(`/collections/${g.slug}`) })),
    ...categories
      .flatMap((c) => c.games)
      .map((g) => ({
        url: absoluteUrl(libraryGameHref(g)),
        ...(g.thumbnailUrl ? { images: [absoluteUrl(g.thumbnailUrl)] } : {}),
      })),
    ...SITEMAP_INFO_PAGES.map((slug) => ({ url: absoluteUrl(`/info/${slug}`) })),
  ];
}
