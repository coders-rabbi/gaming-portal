import React from 'react';
import { GameCard, type GameCardVariant } from '@/components/games/GameCard';
import { NativeAd } from '@/components/ads/NativeAd';
import { ResponsiveBanner } from '@/components/ads/ResponsiveBanner';
import { gameKey, type LibraryGame } from '@/types/gameLibrary';

const COLUMNS: Record<GameCardVariant, string> = {
  standard:
    'grid-cols-2 md:grid-cols-3 xl:grid-cols-4 min-[1400px]:grid-cols-5 min-[1800px]:grid-cols-6 gap-3 sm:gap-4',
  compact:
    'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 min-[1400px]:grid-cols-6 min-[1800px]:grid-cols-7 gap-3',
  featured: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4',
};

interface GameGridProps {
  games: LibraryGame[];
  variant?: GameCardVariant;
  priorityCount?: number;
  newKeys?: string[];
  showGenre?: boolean;
  /** Insert a full-width ad strip after this many games (only when more games follow). */
  adAfter?: number;
  /** Which ad fills that strip. */
  adType?: 'native' | 'banner';
}

/** Responsive grid of game cards: 2 columns on phones up to 5–6 on wide desktops. */
export function GameGrid({
  games,
  variant = 'standard',
  priorityCount = 0,
  newKeys = [],
  showGenre = true,
  adAfter,
  adType = 'native',
}: GameGridProps) {
  const newSet = new Set(newKeys);
  return (
    <div className={`grid ${COLUMNS[variant]}`}>
      {games.map((game, idx) => (
        <React.Fragment key={gameKey(game)}>
          <GameCard
            game={game}
            variant={variant}
            priority={idx < priorityCount}
            isNew={newSet.has(gameKey(game))}
            showGenre={showGenre}
          />
          {adAfter !== undefined && idx + 1 === adAfter && idx + 1 < games.length && (
            adType === 'banner' ? (
              <ResponsiveBanner className="col-span-full my-1" />
            ) : (
              <NativeAd className="col-span-full my-1" />
            )
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
