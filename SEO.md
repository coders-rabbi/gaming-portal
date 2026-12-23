# SEO ও Meta Data গাইড

## ১. Live করার আগে যেটা করতেই হবে

Project root-এ `.env.local` ফাইল বানিয়ে তোমার আসল domain দাও, তারপর build করো:

```
NEXT_PUBLIC_SITE_URL="https://তোমার-domain.com"
```

এটা না দিলে canonical URL, sitemap আর share image সব `http://localhost:3000` দেখাবে।
domain বদলালে আবার `npm run build` দিতে হবে।

## ২. কী বদলাতে চাও → কোথায় যাবে

প্রায় সব কিছু এক ফাইলে: [`lib/seo.ts`](lib/seo.ts)

| কী বদলাবে | কোথায় |
| --- | --- |
| Site-এর নাম, home page title, description, keywords | `lib/seo.ts` → `SITE_CONFIG` |
| অন্য page-এর title-এর শেষের `— BrightPlay` | `SITE_CONFIG.titleTemplate` |
| Share করলে যে ছবি আসে | `public/og-image.png` ফাইলটা বদলে দাও (1200×630 PNG) |
| Twitter/X handle | `SITE_CONFIG.twitterHandle` |
| Google / Bing verification code | `SITE_CONFIG.googleSiteVerification`, `bingSiteVerification` |
| Mobile browser-এর address bar-এর রং | `SITE_CONFIG.themeColor` |
| Games, Categories, Login ইত্যাদি page-এর title/description | `lib/seo.ts` → `PAGE_SEO` |
| কোনো একটা game-এর title/description/share ছবি | `lib/seo.ts` → `GAME_SEO` |
| কোনো category-র title/description | `lib/seo.ts` → `CATEGORY_SEO` |
| About, Privacy ইত্যাদির meta | `app/info/[slug]/page.tsx` → `INFO_PAGES`-এর `title`, `subtitle`, প্রথম section |
| Browser tab-এর icon | `app/icon.svg` |

`GAME_SEO`-তে কোনো game যোগ করার উদাহরণ (key হলো URL-এর `/games/`-এর পরের অংশ):

```ts
'casual/fruit-cutter': {
  title: 'ফল কাটা (Fruit Cutter)',
  description: 'আঙুল চালিয়ে ফল কাটো, বোমা থেকে সাবধান!',
  image: '/share/fruit-cutter.png', // ছবিটা public/share/ এ রাখো
},
```

যে game `GAME_SEO`-তে নেই, তার title/description আসে তার `game.json` থেকে।

## ৩. কোন কোন ফাইলে SEO যোগ হয়েছে

### নতুন ফাইল

| ফাইল | কী নিয়ন্ত্রণ করে |
| --- | --- |
| `lib/seo.ts` | সব SEO সেটিং; title, description, canonical, Open Graph, Twitter card ও JSON-LD বানানোর function |
| `components/seo/JsonLd.tsx` | structured data (JSON-LD) page-এ বসায় |
| `app/sitemap.ts` | `/sitemap.xml` — সব public page; নতুন game নিজে থেকেই যোগ হয় |
| `app/robots.ts` | `/robots.txt` |
| `app/learner-dashboard/layout.tsx` | Dashboard-এর title; search engine-এ লুকানো (noindex) |
| `app/login/layout.tsx` | Login — একই, noindex |
| `app/signup/layout.tsx` | Signup — একই, noindex |
| `app/forgot-password/layout.tsx` | Forgot password — একই, noindex |
| `app/icon.svg` | favicon |
| `public/og-image.png` | share করলে যে ছবি দেখায় |

### আগের ফাইলে যোগ হয়েছে

| ফাইল | URL | কী যোগ হয়েছে |
| --- | --- | --- |
| `app/layout.tsx` | সব page | default title/description, title template, base URL, Open Graph, Twitter card, theme color, verification |
| `app/page.tsx` | `/` | canonical ও meta; JSON-LD: `WebSite`, `Organization` |
| `app/games/page.tsx` | `/games` | meta; JSON-LD: game list |
| `app/categories/page.tsx` | `/categories` | meta; JSON-LD: category list |
| `app/categories/[slug]/page.tsx` | `/categories/...` | `generateMetadata`; JSON-LD: breadcrumb, game list |
| `app/games/[category]/[game]/page.tsx` | `/games/.../...` | `generateMetadata` (title, description, keywords = `game.json`-এর tags); JSON-LD: `VideoGame`, breadcrumb |
| `app/info/[slug]/page.tsx` | `/info/...` | `generateMetadata`; JSON-LD: breadcrumb |
| `next.config.ts` | `/games/*/*/*.html` | game-এর কাঁচা HTML ফাইলে `noindex` header, যাতে Google-এ আসল game page আসে |
| `.env.example` | — | `NEXT_PUBLIC_SITE_URL` |

`public/games/`-এর ভেতরের কোনো game HTML বদলানো হয়নি। উপরের header সব game-এ (নতুনগুলোতেও) কাজ করে।

## ৪. জেনে রাখো

- **Game-এর নিজস্ব share ছবি:** Facebook/Twitter SVG ছবি দেখায় না। তাই যেসব game-এর thumbnail `.svg`, সেগুলোতে `og-image.png` যায়। game folder-এ `thumbnail.png` রাখলে সেটাই যাবে।
- **নতুন info page** বানালে `lib/seo.ts`-এর `SITEMAP_INFO_PAGES`-এ slug যোগ করো।
- **Live করার পর:** Google Search Console-এ site যোগ করে `https://তোমার-domain.com/sitemap.xml` submit করো।
- Google `keywords` tag গণনায় ধরে না; title আর description-ই আসল।
- JSON-LD থাকলেই search result-এ star বা rich card আসবে এমন না। আসল user rating ছাড়া Google game card দেখায় না, তাই কোনো নকল rating দেওয়া হয়নি।

## ৫. নিজে চেক করতে

`npm run build` তারপর `npm start`, browser-এ page খুলে View Source (Ctrl+U) দিয়ে `<head>` দেখো।
Live হলে: [Rich Results Test](https://search.google.com/test/rich-results),
[Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)।
