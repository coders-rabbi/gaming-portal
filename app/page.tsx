import { HeroSection } from '@/components/portal/HeroSection';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { SidebarAds } from '@/components/portal/AdSlots';
import { FeaturedGames } from '@/components/portal/FeaturedGames';
import { CategoryGrid } from '@/components/portal/CategoryGrid';
import { NewGames } from '@/components/portal/NewGames';
import { PopularGames } from '@/components/portal/PopularGames';
import { EducationalSection } from '@/components/portal/EducationalSection';
import { DailyQuizSection } from '@/components/portal/DailyQuizSection';

export default function HomePage() {
  return (
    <div>
      <HeroSection />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Homepage Banner Advertisement Placeholder */}
        <div className="pt-8">
          <AdvertisementPlaceholder variant="banner" />
        </div>

        <FeaturedGames />

        <div className="border-t border-line" />

        <CategoryGrid />

        <div className="border-t border-line" />

        <NewGames />

        <div className="border-t border-line" />

        {/* Popular Games + Desktop Sidebar Ad */}
        <div className="py-10 sm:py-12 grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div className="xl:col-span-9 [&>section]:py-0">
            <PopularGames />
          </div>
          <div className="xl:col-span-3 xl:pt-16 flex flex-col">
            <SidebarAds />
          </div>
        </div>

        <div className="border-t border-line" />

        <EducationalSection />

        <div className="border-t border-line" />

        <DailyQuizSection />
      </div>
    </div>
  );
}
