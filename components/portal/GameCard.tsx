"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Heart, Play, Star } from 'lucide-react';
import { GameThumbnail } from '@/components/portal/GameThumbnail';
import { usePortal } from '@/components/portal/PortalProvider';
import type { Game } from '@/types/portal';

interface GameCardProps {
  game: Game;
  index?: number;
  showPlayCount?: boolean;
  priority?: boolean;
}

export function GameCard({
  game,
  index = 0,
  showPlayCount = true,
  priority = false,
}: GameCardProps) {
  const { isFavorite, toggleFavorite } = usePortal();
  const favorited = isFavorite(game.slug);

  const handleFavoriteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(game.slug);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group h-full flex flex-col bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(23,37,84,0.04)] hover:shadow-[0_12px_28px_rgba(53,99,233,0.12)] hover:border-[#3563E9]/35 hover:-translate-y-1 transition-all duration-200 overflow-hidden"
    >
      {/* 16:9 Thumbnail Area */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#E8F1FF]">
        <Link href={`/games/${game.slug}`} className="block w-full h-full focus-visible:outline-none">
          <GameThumbnail game={game} priority={priority} />
        </Link>

        {/* Single optional corner tag (NEW or POPULAR) */}
        {game.isNew ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#48C78E] text-[#172554] text-[11px] font-bold tracking-wide shadow-sm pointer-events-none">
            NEW
          </span>
        ) : game.isPopular ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#FFD54F] text-[#172554] text-[11px] font-bold tracking-wide shadow-sm pointer-events-none">
            POPULAR
          </span>
        ) : null}

        {/* Touch-friendly Favorite Button (>= 40px target) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={handleFavoriteClick}
          aria-label={favorited ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
          aria-pressed={favorited}
          className={`absolute top-2 right-2 w-10 h-10 rounded-full flex items-center justify-center transition-colors shadow-sm backdrop-blur-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-[#3563E9] ${
            favorited
              ? 'bg-white text-[#E11D48]'
              : 'bg-white/90 text-[#64748B] hover:text-[#E11D48] hover:bg-white'
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform ${favorited ? 'fill-[#E11D48] scale-110' : ''}`}
            aria-hidden="true"
          />
        </motion.button>
      </div>

      {/* Card Body */}
      <div className="flex-1 flex flex-col justify-between p-4 gap-3">
        <div>
          <Link
            href={`/games/${game.slug}`}
            className="block font-heading text-[17px] font-bold text-[#172554] group-hover:text-[#3563E9] transition-colors truncate"
          >
            {game.title}
          </Link>

          {/* Zero-Pill Clean Unboxed Metadata */}
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#64748B]">
            <span className="font-medium text-[#3563E9]">{game.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>Ages {game.ageRange}</span>
            {showPlayCount && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{game.playCountLabel}</span>
              </>
            )}
          </div>

          <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-[#64748B] line-clamp-2">
            {game.shortDescription}
          </p>
        </div>

        <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#172554] tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#FFD54F] text-[#D97706]" aria-hidden="true" />
            {game.rating.toFixed(1)}
          </span>

          <Link
            href={`/games/${game.slug}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3563E9] text-white text-xs font-semibold hover:bg-[#2851CC] transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            <span>View Game</span>
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
