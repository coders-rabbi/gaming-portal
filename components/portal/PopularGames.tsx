import { GAMES } from '@/data/games';
import { GameGrid } from '@/components/portal/GameGrid';
import { SectionHeading } from '@/components/portal/SectionHeading';

export function PopularGames() {
  const popular = [...GAMES]
    .filter((game) => game.isPopular)
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 5);

  return (
    <section aria-labelledby="popular-games-heading" className="py-10 sm:py-12">
      <SectionHeading
        title="Popular Games"
        subtitle="Trending adventures kids keep coming back to every day."
        actionLabel="See Most Popular"
        actionHref="/games?sort=popular"
      />
      <GameGrid games={popular} columns={3} ads={1} mobileAd={false} />
    </section>
  );
}
