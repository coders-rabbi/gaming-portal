import { GAMES } from '@/data/games';
import { GameGrid } from '@/components/portal/GameGrid';
import { SectionHeading } from '@/components/portal/SectionHeading';

export function FeaturedGames() {
  const featured = GAMES.filter((game) => game.isFeatured).slice(0, 5);

  return (
    <section aria-labelledby="featured-games-heading" className="py-10 sm:py-12">
      <SectionHeading
        title="Featured Games"
        subtitle="Hand-picked favorites loved by students, parents, and teachers."
        actionLabel="Explore All Games"
        actionHref="/games"
      />
      <GameGrid games={featured} columns={3} priorityCount={3} ads={1} />
    </section>
  );
}
