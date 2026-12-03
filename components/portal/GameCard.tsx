"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Play, Star } from 'lucide-react';
import { GameThumbnail } from '@/components/portal/GameThumbnail';
import type { Game } from '@/types/portal';

interface GameCardProps {
  game: Game;
  index?: number;
  priority?: boolean;
}

export function GameCard({ game, index = 0, priority = false }: GameCardProps) {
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
      className="group relative aspect-video h-full w-full overflow-hidden rounded-xl bg-[#121F4A] ring-1 ring-white/10 hover:ring-[#FFD54F]/70 shadow-[0_8px_20px_rgba(0,0,0,0.25)] hover:shadow-[0_16px_34px_rgba(0,0,0,0.45)] hover:-translate-y-1 transition-all duration-200"
    >
      <Link
        href={`/games/${game.slug}`}
        className="block w-full h-full rounded-xl focus-visible:outline-none"
      >
        <GameThumbnail game={game} priority={priority} />

        {/* Hover / keyboard-focus overlay */}
        <div className="absolute inset-0 flex flex-col justify-end gap-1 rounded-xl bg-gradient-to-t from-[#0F1D47]/95 via-[#0F1D47]/55 to-transparent p-3 sm:p-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <h3 className="font-heading text-sm sm:text-[17px] font-bold text-white truncate">
            {game.title}
          </h3>
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-white/90 tabular-nums">
            <span className="inline-flex items-center gap-1 min-w-0">
              <Play className="w-3 h-3 shrink-0 fill-current" aria-hidden="true" />
              <span className="truncate">{game.playCountLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#FFD54F] text-[#FFD54F]" aria-hidden="true" />
              <span className="sr-only">Rating</span>
              {game.rating.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Keyboard focus ring, drawn above the thumbnail */}
        <span className="pointer-events-none absolute inset-0 rounded-xl group-focus-within:ring-2 group-focus-within:ring-inset group-focus-within:ring-[#FFD54F]" aria-hidden="true" />
      </Link>
    </motion.article>
  );
}
