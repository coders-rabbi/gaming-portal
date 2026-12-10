"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Gamepad2 } from 'lucide-react';
import { LibraryGameCard } from '@/components/library/LibraryGameCard';
import {
  categoryAccent,
  gameCountLabel,
  gameKey,
  libraryCategoryHref,
  type LibraryCategory,
} from '@/types/gameLibrary';

/**
 * One homepage row per category: a snap-scrolling strip of game cards.
 * Mobile shows a peek of the next card to invite swiping; wider screens get
 * prev/next buttons that only appear when the row actually overflows.
 */
export function CategoryShelf({ category, index = 0 }: { category: LibraryCategory; index?: number }) {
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
  }, [update]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  const headingId = `shelf-${category.slug}`;

  return (
    <motion.section
      id={`category-${category.slug}`}
      aria-labelledby={headingId}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.2), ease: [0.16, 1, 0.3, 1] }}
      className="scroll-mt-20"
    >
      <div className="flex items-end justify-between gap-3 mb-4 sm:mb-5">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl ${categoryAccent(category.slug)} flex items-center justify-center shrink-0`}
          >
            <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id={headingId}
              className="font-display uppercase text-2xl sm:text-3xl font-bold leading-tight text-ink truncate"
            >
              {category.name}
            </h2>
            <p className="text-xs sm:text-sm text-subtle font-mono tabular-nums">
              {gameCountLabel(category.games.length)}
              {category.description ? <span className="font-sans"> · {category.description}</span> : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(canPrev || canNext) && (
            <div className="hidden sm:flex items-center gap-2">
              <ShelfButton label={`Previous ${category.name} games`} disabled={!canPrev} onClick={() => scrollByPage(-1)}>
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </ShelfButton>
              <ShelfButton label={`More ${category.name} games`} disabled={!canNext} onClick={() => scrollByPage(1)}>
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </ShelfButton>
            </div>
          )}
          <Link
            href={libraryCategoryHref(category.slug)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-line-strong text-xs font-bold uppercase tracking-wider text-ink hover:bg-[#FFD54F] hover:border-[#FFD54F] hover:text-[#172554] transition-colors whitespace-nowrap"
          >
            <span className="hidden sm:inline">View all</span>
            <span className="sm:hidden">All</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div
        ref={rowRef}
        onScroll={update}
        className="-mx-4 px-4 sm:mx-0 sm:px-0 py-2 -my-2 flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth scroll-px-4 sm:scroll-px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {category.games.map((game, idx) => (
          <div
            key={gameKey(game)}
            className="snap-start shrink-0 basis-[78%] sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-2.5rem)/3)]"
          >
            <LibraryGameCard game={game} index={idx} priority={index === 0 && idx < 4} showCategory={false} />
          </div>
        ))}
      </div>
    </motion.section>
  );
}

function ShelfButton({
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
      className="w-10 h-10 rounded-full border border-line-strong text-ink flex items-center justify-center transition-colors hover:bg-soft disabled:opacity-35 disabled:cursor-default cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F]"
    >
      {children}
    </button>
  );
}
