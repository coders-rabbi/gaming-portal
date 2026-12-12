import type { MetadataRoute } from 'next';
import { getGameLibrary } from '@/lib/gameLibrary';
import { SITEMAP_INFO_PAGES, absoluteUrl } from '@/lib/seo';
import { libraryCategoryHref, libraryGameHref } from '@/types/gameLibrary';

/** Served at /sitemap.xml. New game folders are added automatically on the next build. */
export default function sitemap(): MetadataRoute.Sitemap {
  const categories = getGameLibrary();
  return [
    { url: absoluteUrl('/') },
    { url: absoluteUrl('/games') },
    { url: absoluteUrl('/categories') },
    ...categories.map((c) => ({ url: absoluteUrl(libraryCategoryHref(c.slug)) })),
    ...categories
      .flatMap((c) => c.games)
      .map((g) => ({
        url: absoluteUrl(libraryGameHref(g)),
        ...(g.thumbnailUrl ? { images: [absoluteUrl(g.thumbnailUrl)] } : {}),
      })),
    ...SITEMAP_INFO_PAGES.map((slug) => ({ url: absoluteUrl(`/info/${slug}`) })),
  ];
}
