/**
 * ============================================================================
 *  SEO SETTINGS — সব SEO / meta data এখান থেকে বদলাও (change everything here)
 * ============================================================================
 *
 *  1. SITE URL      -> .env.local ফাইলে  NEXT_PUBLIC_SITE_URL="https://your-domain.com"
 *  2. SITE_CONFIG   -> site এর নাম, default title/description, share image, keywords
 *  3. PAGE_SEO      -> প্রতিটা fixed page এর title ও description
 *  4. GAME_SEO      -> কোনো নির্দিষ্ট game এর title/description/image বদলাতে
 *  5. CATEGORY_SEO  -> কোনো নির্দিষ্ট category এর title/description বদলাতে
 */
import type { Metadata } from 'next';

/* ------------------------------------------------------------- 1. site URL */

/**
 * PLACEHOLDER — this is NOT a real domain. Set NEXT_PUBLIC_SITE_URL (see .env.example)
 * before building for production, otherwise canonical URLs, sitemap and share
 * images will point at localhost.
 */
const PLACEHOLDER_URL = 'http://localhost:3000';

function resolveSiteUrl(): string {
  // APP_URL is what AI Studio / Cloud Run injects; used only if the first is not set.
  for (const value of [process.env.NEXT_PUBLIC_SITE_URL, process.env.APP_URL]) {
    if (value && /^https?:\/\//i.test(value)) return value.replace(/\/+$/, '');
  }
  if (process.env.NODE_ENV === 'production') {
    console.warn(`[seo] NEXT_PUBLIC_SITE_URL is not set; using placeholder ${PLACEHOLDER_URL}`);
  }
  return PLACEHOLDER_URL;
}

export const SITE_URL = resolveSiteUrl();

/* --------------------------------------------------------- 2. site defaults */

export const SITE_CONFIG = {
  name: 'BrightPlay',
  /** Home page <title>, also used when a page has no title of its own. */
  defaultTitle: 'BrightPlay — Play for Fun with Learn',
  /** Other pages become "<page title> — BrightPlay". */
  titleTemplate: '%s — BrightPlay',
  description:
    'Free, safe educational games for children aged 5 to 15. Play math, science, puzzle, word and racing games in your browser, in Bangla and English.',
  /** Google ignores keywords; some other search engines still read them. */
  keywords: [
    'kids games',
    'educational games',
    'online games for children',
    'learning games',
    'bangla games',
    'বাংলা গেম',
    'বাচ্চাদের শেখার খেলা',
  ],
  locale: 'en_US',
  /** Picture shown when a link is shared. File lives in public/ — replace it to change (1200×630). */
  shareImage: '/og-image.png',
  shareImageAlt: 'BrightPlay — Play for Fun with Learn',
  /** Browser address bar colour on phones. */
  themeColor: '#1A2860',
  /** Set to "@yourhandle" if the site gets an X/Twitter account. */
  twitterHandle: '',
  /** Verification codes from Google Search Console / Bing Webmaster (leave '' if none). */
  googleSiteVerification: '',
  bingSiteVerification: '',
};

/* ------------------------------------------------------------ 3. fixed pages */

export const PAGE_SEO = {
  games: {
    title: 'All Games',
    description: 'Search and play every BrightPlay game, grouped by category. Free in your browser.',
  },
  categories: {
    title: 'Game Categories',
    description:
      'Browse BrightPlay games by category — casual, educational and racing games for children.',
  },
  // Private pages: these are never shown in search results (see NO_INDEX below).
  dashboard: {
    title: 'My Dashboard',
    description: 'Your favorite games, recent plays and learner profile.',
  },
  login: { title: 'Sign In', description: 'Sign in to your BrightPlay account.' },
  signup: { title: 'Create Account', description: 'Create a BrightPlay account.' },
  forgotPassword: { title: 'Reset Password', description: 'Reset your BrightPlay password.' },
};

/* --------------------------------------------------------- 4 & 5. overrides */

export interface SeoOverride {
  title?: string;
  description?: string;
  /** Path in public/ (e.g. "/share/word-game.png") or full URL. PNG/JPG, 1200×630. */
  image?: string;
}

/**
 * Key = "<category>/<game>" exactly as in the page URL /games/<category>/<game>.
 * A game not listed here uses its game.json title/description, or a generated one.
 */
export const GAME_SEO: Record<string, SeoOverride> = {
  'casual/block-blaster': {
    description:
      'Block Blaster — block বসাও, line ভাঙো, score বানাও! A free block puzzle with 20 levels and three difficulty modes.',
  },
  'educational/eco-hero': {
    description:
      'Eco Hero — sort waste into the right bins and learn to save energy and water at home. A free environment game for kids.',
  },
  'educational/number-correction': {
    title: 'Number Connect',
    description:
      'Number Connect — a free number puzzle with levels. Connect the numbers, beat your best score and train your brain.',
  },
  'educational/science-experiment': {
    title: 'Science Experiment Lab',
    description:
      'বিজ্ঞান ল্যাব — ভার্চুয়াল ল্যাবে উপকরণ মিশিয়ে, তাপ দিয়ে মজার বিজ্ঞান পরীক্ষা করো। A free science experiment game for kids.',
  },
  'educational/word-game': {
    title: 'শব্দ গড়ো (Word Game)',
    description:
      'শব্দ গড়ো — এলোমেলো অক্ষর সাজিয়ে সঠিক শব্দ বানাও। Free Bangla and English word puzzle with 20 levels each.',
  },
  'racing/bike-racing': {
    title: 'Bike Racing 3D',
    description:
      'বাইক রেসিং 3D — গাড়ি এড়িয়ে, কয়েন তুলে ফিনিশ লাইনে পৌঁছাও! A free 3D bike racing game in your browser.',
  },
  'racing/car-racing': {
    title: 'Bangladesh Highway — 3D Car Racing',
    description:
      'Bangladesh Highway — ট্রাফিক বাঁচিয়ে গাড়ি চালাও আর নতুন নতুন রাস্তা ঘুরে দেখো। A free 3D car racing game with 20 routes.',
  },
};

/** Key = category slug as in /categories/<slug>. */
export const CATEGORY_SEO: Record<string, SeoOverride> = {
  casual: {
    description:
      'Free casual games for kids — puzzles, sorting, fishing, archery, hidden objects and more.',
  },
  educational: {
    description:
      'Free educational games for kids — flags, clock reading, money math, science, space and words.',
  },
  racing: {
    description: 'Free racing games for kids — bike, car and rickshaw rides in your browser.',
  },
};

/** /info/<slug> pages listed in sitemap.xml (content lives in app/info/[slug]/page.tsx). */
export const SITEMAP_INFO_PAGES = ['about', 'contact', 'privacy', 'terms', 'safety'];

/* ------------------------------------------------------------------ helpers */

/** Keeps a page out of search results. */
export const NO_INDEX: Metadata['robots'] = { index: false, follow: false };

export function absoluteUrl(path: string): string {
  return new URL(path, `${SITE_URL}/`).toString();
}

/** Social networks do not show SVG pictures, so only use raster images for sharing. */
export function shareableImage(url: string | undefined): string | undefined {
  return url && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url) ? url : undefined;
}

/** Search results cut descriptions at about 160 characters. */
export function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

/**
 * Title, description, canonical URL, Open Graph and Twitter card for one page.
 * Next.js does not merge openGraph/twitter between layout and page, so every
 * page builds the full set through this function.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  keywords,
}: {
  /** Page title without the site name; omit on the home page. */
  title?: string;
  description: string;
  /** Path of the page, e.g. "/games". */
  path: string;
  image?: string;
  keywords?: string[];
}): Metadata {
  const fullTitle = title
    ? SITE_CONFIG.titleTemplate.replace('%s', title)
    : SITE_CONFIG.defaultTitle;
  const images = image
    ? [{ url: image, alt: fullTitle }]
    : [{ url: SITE_CONFIG.shareImage, width: 1200, height: 630, alt: SITE_CONFIG.shareImageAlt }];
  const summary = clip(description);

  return {
    title: title ?? { absolute: SITE_CONFIG.defaultTitle },
    description: summary,
    keywords: keywords?.length ? keywords : SITE_CONFIG.keywords,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_CONFIG.name,
      locale: SITE_CONFIG.locale,
      url: path,
      title: fullTitle,
      description: summary,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: summary,
      images,
      ...(SITE_CONFIG.twitterHandle ? { site: SITE_CONFIG.twitterHandle } : {}),
    },
  };
}

/* ------------------------------------------------ structured data (JSON-LD) */

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function itemListJsonLd(name: string, path: string, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    url: absoluteUrl(path),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}
