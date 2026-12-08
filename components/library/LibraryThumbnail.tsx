"use client";

import React, { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { LibraryGame } from '@/types/gameLibrary';

/** Brand palette pairs used for the default (generated) thumbnail. */
const DEFAULT_GRADIENTS: [string, string][] = [
  ['#3563E9', '#55C8F5'],
  ['#48C78E', '#55C8F5'],
  ['#8B5CF6', '#3563E9'],
  ['#F59E0B', '#FFD54F'],
  ['#E11D48', '#F59E0B'],
  ['#0F766E', '#48C78E'],
];

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** CSS background for a game's default (generated) thumbnail. */
export function gameGradient(game: Pick<LibraryGame, 'categorySlug' | 'slug'>): string {
  const [from, to] = DEFAULT_GRADIENTS[hash(game.categorySlug + game.slug) % DEFAULT_GRADIENTS.length];
  return `linear-gradient(135deg, ${from}, ${to})`;
}

interface LibraryThumbnailProps {
  game: Pick<LibraryGame, 'title' | 'thumbnailUrl' | 'categorySlug' | 'categoryName' | 'slug'>;
  priority?: boolean;
  className?: string;
}

export function LibraryThumbnail({ game, priority = false, className = '' }: LibraryThumbnailProps) {
  const [failed, setFailed] = useState(false);

  if (game.thumbnailUrl && !failed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-soft ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary files from public/games */}
        <img
          src={game.thumbnailUrl}
          alt={`${game.title} thumbnail`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${game.title} default thumbnail`}
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        style={{ background: gameGradient(game) }}
      >
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/15" aria-hidden="true" />
        <div className="absolute -bottom-10 -left-6 w-28 h-28 rounded-full bg-white/10" aria-hidden="true" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-white text-center">
          <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-sm">
            <Gamepad2 className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
          </span>
          <span className="font-heading font-bold text-sm sm:text-base leading-tight line-clamp-2 drop-shadow-sm">
            {game.title}
          </span>
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-white/80">
            {game.categoryName}
          </span>
        </div>
      </div>
    </div>
  );
}
