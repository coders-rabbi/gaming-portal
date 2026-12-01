import { GameCard } from '@/components/portal/GameCard';
import type { Game } from '@/types/portal';

interface GameGridProps {
  games: Game[];
  showPlayCount?: boolean;
  columns?: 2 | 3 | 4;
  priorityCount?: number;
}

export function GameGrid({
  games,
  showPlayCount = true,
  columns = 3,
  priorityCount = 0,
}: GameGridProps) {
  const gridCols =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : columns === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={`grid ${gridCols} gap-4 sm:gap-6`}>
      {games.map((game, idx) => (
        <GameCard
          key={game.id}
          game={game}
          index={idx}
          showPlayCount={showPlayCount}
          priority={idx < priorityCount}
        />
      ))}
    </div>
  );
}
