import type { Metadata } from 'next';
import { HeroSection } from '@/components/portal/HeroSection';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { DailyQuizSection } from '@/components/portal/DailyQuizSection';
import { CategoryShelves } from '@/components/library/CategoryShelves';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG, SITE_URL, absoluteUrl, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  description: SITE_CONFIG.description,
  path: '/',
});

const homeJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: SITE_URL,
    description: SITE_CONFIG.description,
    inLanguage: ['en', 'bn'],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.name,
    url: SITE_URL,
    logo: absoluteUrl('/icon.svg'),
  },
];

export default function HomePage() {
  return (
    <div>
      <JsonLd data={homeJsonLd} />
      <HeroSection />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* One section per category, straight after the hero */}
        <CategoryShelves />

        {/* Homepage Banner Advertisement Placeholder */}
        <AdvertisementPlaceholder variant="banner" />

        <div className="mt-10 border-t border-line" />

        <DailyQuizSection />
      </div>
    </div>
  );
}
