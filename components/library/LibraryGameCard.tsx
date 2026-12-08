"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Play } from 'lucide-react';
import { LibraryThumbnail } from '@/components/library/LibraryThumbnail';
import { AdCard, useMediaQuery } from '@/components/portal/AdSlots';
import { gameKey, libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

interface LibraryGameCardProps {
  game: LibraryGame;
  index?: number;
  priority?: boolean;
  showCategory?: boolean;
}

export function LibraryGameCard({
  game,
  index = 0,
  priority = false,
  showCategory = true,
}: LibraryGameCardProps) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group relative aspect-video w-full overflow-hidden rounded-xl bg-surface ring-1 ring-line hover:ring-[#FFD54F]/70 shadow-[0_8px_20px_rgba(0,0,0,0.25)] hover:shadow-[0_16px_34px_rgba(0,0,0,0.45)] hover:-translate-y-1 transition-all duration-200"
    >
      <Link
        href={libraryGameHref(game)}
        className="block w-full h-full rounded-xl focus-visible:outline-none"
        aria-label={`Play ${game.title}`}
      >
        <LibraryThumbnail game={game} priority={priority} />

        {/* Title strip (always visible when a real thumbnail hides the name) */}
        {game.thumbnailUrl && (
          <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 bg-gradient-to-t from-[#0F1D47]/90 via-[#0F1D47]/50 to-transparent">
            <h3 className="font-heading text-sm sm:text-[17px] font-bold text-white truncate">
              {game.title}
            </h3>
            {showCategory && (
              <p className="text-[11px] sm:text-xs font-medium text-white/75 truncate">
                {game.categoryName}
              </p>
            )}
          </div>
        )}

        {/* Hover / focus play badge */}
        <div className="absolute inset-0 flex items-center justify-center bg-[#0F1D47]/35 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <span className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#FFD54F] text-[#172554] text-xs sm:text-sm font-bold shadow-lg">
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            Play
          </span>
        </div>

        <span
          className="pointer-events-none absolute inset-0 rounded-xl group-focus-within:ring-2 group-focus-within:ring-inset group-focus-within:ring-[#FFD54F]"
          aria-hidden="true"
        />
      </Link>
    </motion.article>
  );
}

/** The first ad follows two games (a full mobile row); later ones follow every third game. */
const FIRST_AD_AFTER = 2;
const AD_EVERY = 3;

export function LibraryGameGrid({
  games,
  priorityCount = 0,
  showCategory = true,
  ads = 0,
}: {
  games: LibraryGame[];
  priorityCount?: number;
  showCategory?: boolean;
  /** Ad cards mixed in with the games (one at most on mobile). */
  ads?: number;
}) {
  const wide = useMediaQuery('(min-width: 768px)');
  const adCount = Math.min(wide ? ads : Math.min(ads, 1), games.length);
  const adPositions = Array.from({ length: adCount }, (_, i) =>
    Math.min(FIRST_AD_AFTER + i * AD_EVERY, games.length),
  );

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
      {games.map((game, idx) => (
        <React.Fragment key={gameKey(game)}>
          <LibraryGameCard
            game={game}
            index={idx}
            priority={idx < priorityCount}
            showCategory={showCategory}
          />
          {adPositions.map((position, adIndex) =>
            position === idx + 1 ? <AdCard key={`ad-${adIndex}`} /> : null,
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
