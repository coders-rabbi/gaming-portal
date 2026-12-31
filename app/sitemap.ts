import type { MetadataRoute } from 'next';
import { getGameLibrary } from '@/lib/gameLibrary';
import { getCatalogGames } from '@/lib/catalog';
import { GENRES } from '@/data/collections';
import { genreGames } from '@/lib/collections';
import { SITEMAP_INFO_PAGES, absoluteUrl } from '@/lib/seo';
import { libraryCategoryHref, libraryGameHref } from '@/types/gameLibrary';
import { getPublishedCourses } from '@/services/course';

/** Courses come from the API, so the sitemap is rebuilt hourly. */
export const revalidate = 3600;

/** Served at /sitemap.xml. New game folders are added automatically on the next build. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Without the API the sitemap still lists everything else
  const courses = await getPublishedCourses().catch(() => []);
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
    { url: absoluteUrl('/courses') },
    ...courses.map((c) => ({ url: absoluteUrl(`/courses/${c.slug}`), lastModified: c.updated_at })),
    ...SITEMAP_INFO_PAGES.map((slug) => ({ url: absoluteUrl(`/info/${slug}`) })),
  ];
}
