import { HeroSection } from '@/components/portal/HeroSection';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { DailyQuizSection } from '@/components/portal/DailyQuizSection';
import { CategoryShelves } from '@/components/library/CategoryShelves';

export default function HomePage() {
  return (
    <div>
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
