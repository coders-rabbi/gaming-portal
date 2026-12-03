"use client";

import React from 'react';
import { AdCard, useMediaQuery } from '@/components/portal/AdSlots';
import { GameCard } from '@/components/portal/GameCard';
import type { Game } from '@/types/portal';

interface GameGridProps {
  games: Game[];
  columns?: 2 | 3 | 4;
  priorityCount?: number;
  /** Ad cards mixed in with the games on tablet and desktop. */
  ads?: number;
  /** Whether this grid carries the page's single mobile ad. */
  mobileAd?: boolean;
}

/** The first ad follows two games (a full mobile row); later ones follow every third game. */
const FIRST_AD_AFTER = 2;
const AD_EVERY = 3;

export function GameGrid({
  games,
  columns = 3,
  priorityCount = 0,
  ads = 0,
  mobileAd = true,
}: GameGridProps) {
  const wide = useMediaQuery('(min-width: 768px)');
  const adCount = Math.min(wide ? ads : mobileAd ? Math.min(ads, 1) : 0, games.length);

  // How many games come before each ad; short lists push the leftovers to the end.
  const adPositions = Array.from({ length: adCount }, (_, index) =>
    Math.min(FIRST_AD_AFTER + index * AD_EVERY, games.length)
  );

  const gridCols =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : columns === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={`grid ${gridCols} gap-4 sm:gap-6`}>
      {games.map((game, idx) => (
        <React.Fragment key={game.id}>
          <GameCard game={game} index={idx} priority={idx < priorityCount} />
          {adPositions.map((position, adIndex) =>
            position === idx + 1 ? <AdCard key={`ad-${adIndex}`} /> : null
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
