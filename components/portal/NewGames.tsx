import { GAMES } from '@/data/games';
import { GameGrid } from '@/components/portal/GameGrid';
import { SectionHeading } from '@/components/portal/SectionHeading';

export function NewGames() {
  const newGames = GAMES.filter((game) => game.isNew)
    .sort((a, b) => a.addedDaysAgo - b.addedDaysAgo)
    .slice(0, 3);

  return (
    <section aria-labelledby="new-games-heading" className="py-10 sm:py-12">
      <SectionHeading
        title="New Games"
        subtitle="Freshly added puzzles, science quests, and creative studios ready to explore."
        actionLabel="View All"
        actionHref="/new-games"
      />
      <GameGrid games={newGames} columns={4} ads={1} mobileAd={false} />
    </section>
  );
}
