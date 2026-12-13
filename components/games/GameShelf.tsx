"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GameCard, type GameCardVariant } from '@/components/games/GameCard';
import { SectionHeader, type SectionHeaderProps } from '@/components/games/SectionHeader';
import { gameKey, type LibraryGame } from '@/types/gameLibrary';

/** How much of the row one card takes, per breakpoint. */
const BASIS: Record<GameCardVariant, string> = {
  featured: 'basis-[86%] sm:basis-[calc((100%-1rem)/2)] xl:basis-[calc((100%-2rem)/3)]',
  standard:
    'basis-[74%] sm:basis-[calc((100%-1rem)/2)] md:basis-[calc((100%-2rem)/3)] xl:basis-[calc((100%-3rem)/4)] min-[1400px]:basis-[calc((100%-4rem)/5)] min-[1800px]:basis-[calc((100%-5rem)/6)]',
  compact:
    'basis-[44%] sm:basis-[calc((100%-1.5rem)/3)] md:basis-[calc((100%-2.25rem)/4)] xl:basis-[calc((100%-3rem)/5)] min-[1400px]:basis-[calc((100%-3.75rem)/6)] min-[1800px]:basis-[calc((100%-4.5rem)/7)]',
};

interface GameShelfProps extends Omit<SectionHeaderProps, 'children'> {
  games: LibraryGame[];
  variant?: GameCardVariant;
  /** Keys ("<category>/<game>") of games that get a "New" badge. */
  newKeys?: string[];
  /** Cards that load their artwork eagerly (first screen). */
  priorityCount?: number;
  showGenre?: boolean;
  /** Content between the header and the row (e.g. filter chips). */
  toolbar?: React.ReactNode;
  className?: string;
}

/**
 * A titled, horizontally scrolling row of game cards. Snap-scrolls on touch;
 * arrow buttons appear on wider screens only when the row overflows.
 */
export function GameShelf({
  games,
  variant = 'standard',
  newKeys = [],
  priorityCount = 0,
  showGenre = true,
  toolbar,
  className = '',
  ...header
}: GameShelfProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update, games]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  if (games.length === 0) return null;
  const newSet = new Set(newKeys);
  const gap = variant === 'compact' ? 'gap-3 sm:gap-3' : 'gap-3 sm:gap-4';

  return (
    <section aria-labelledby={header.id} className={className}>
      <SectionHeader {...header}>
        {(canPrev || canNext) && (
          <div className="hidden md:flex items-center gap-1.5">
            <ArrowButton label="Scroll left" disabled={!canPrev} onClick={() => scrollByPage(-1)}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </ArrowButton>
            <ArrowButton label="Scroll right" disabled={!canNext} onClick={() => scrollByPage(1)}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </ArrowButton>
          </div>
        )}
      </SectionHeader>

      {toolbar}

      <div
        ref={rowRef}
        onScroll={update}
        className={`no-scrollbar -mx-4 flex snap-x snap-mandatory overflow-x-auto scroll-smooth px-4 py-2 -my-2 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:px-0 lg:scroll-px-0 ${gap}`}
      >
        {games.map((game, idx) => (
          <div key={gameKey(game)} className={`shrink-0 snap-start ${BASIS[variant]}`}>
            <GameCard
              game={game}
              variant={variant}
              priority={idx < priorityCount}
              isNew={newSet.has(gameKey(game))}
              showGenre={showGenre}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-ink ring-1 ring-white/10 transition-colors hover:bg-white/[0.12] disabled:cursor-default disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky"
    >
      {children}
    </button>
  );
}
