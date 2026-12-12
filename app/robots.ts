import type { MetadataRoute } from 'next';
import { SITE_URL, absoluteUrl } from '@/lib/seo';

/**
 * Served at /robots.txt.
 * Private pages are deliberately not "disallow"ed: search engines must be able to
 * open them to read their noindex tag.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: absoluteUrl('/sitemap.xml'),
    host: SITE_URL,
  };
}
