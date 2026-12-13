"use client";

import React, { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { LibraryGame } from '@/types/gameLibrary';

/** KiduLand palette pairs used for the default (generated) thumbnail. */
const DEFAULT_GRADIENTS: [string, string][] = [
  ['#8B5CF6', '#38BDF8'],
  ['#22C55E', '#38BDF8'],
  ['#8B5CF6', '#EC4899'],
  ['#FB923C', '#FACC15'],
  ['#F43F5E', '#FB923C'],
  ['#0EA5E9', '#6366F1'],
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
  /** Scale the artwork when an ancestor with the `group` class is hovered. */
  zoomOnHover?: boolean;
}

export function LibraryThumbnail({
  game,
  priority = false,
  className = '',
  zoomOnHover = true,
}: LibraryThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const zoom = zoomOnHover ? 'group-hover:scale-[1.06]' : '';

  if (game.thumbnailUrl && !failed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-surface ${className}`}>
        {!loaded && <div className="absolute inset-0 kl-skeleton" aria-hidden="true" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary files from public/games */}
        <img
          src={game.thumbnailUrl}
          alt={`${game.title} game artwork`}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onLoad={() => setLoaded(true)}
          ref={(img) => {
            // Cached images can finish before React attaches onLoad
            if (img?.complete && img.naturalWidth > 0) setLoaded(true);
          }}
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-[transform,opacity] duration-500 ease-out ${zoom} ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${game.title} artwork`}
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <div
        className={`absolute inset-0 transition-transform duration-500 ease-out ${zoom}`}
        style={{ background: gameGradient(game) }}
      >
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/15" aria-hidden="true" />
        <div className="absolute -bottom-10 -left-6 w-28 h-28 rounded-full bg-white/10" aria-hidden="true" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-white text-center">
          <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shadow-sm">
            <Gamepad2 className="w-6 h-6" aria-hidden="true" />
          </span>
          <span className="font-heading font-bold text-sm sm:text-base leading-tight line-clamp-2 drop-shadow-sm">
            {game.title}
          </span>
        </div>
      </div>
    </div>
  );
}
