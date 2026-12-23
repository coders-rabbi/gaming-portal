"use client";

import { useMemo, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { GameGrid } from '@/components/games/GameGrid';
import { GENRE_ICONS } from '@/components/games/icons';
import { genresWithGames, sortGames, SORT_OPTIONS, type SortKey } from '@/lib/collections';
import type { LibraryGame } from '@/types/gameLibrary';

interface CollectionViewProps {
  games: LibraryGame[];
  newKeys?: string[];
  /** Offer genre chips that narrow the list (hidden when only one genre applies). */
  genreFilter?: boolean;
  /** Genre to leave out of the chips (the page's own genre). */
  excludeGenre?: string;
  initialSort?: SortKey;
  showGenre?: boolean;
}

/** A collection page body: sort + optional genre filter, then the game grid. */
export function CollectionView({
  games,
  newKeys = [],
  genreFilter = true,
  excludeGenre,
  initialSort = 'featured',
  showGenre = true,
}: CollectionViewProps) {
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [genre, setGenre] = useState<string>('all');

  const genres = useMemo(
    () => genresWithGames(games).filter((g) => g.genre.slug !== excludeGenre && g.games.length < games.length),
    [games, excludeGenre],
  );

  const shown = useMemo(() => {
    const filtered = genre === 'all' ? games : genres.find((g) => g.genre.slug === genre)?.games ?? games;
    return sortGames(filtered, sort);
  }, [games, genres, genre, sort]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {genreFilter && genres.length > 1 ? (
          <div
            role="group"
            aria-label="Filter by genre"
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
          >
            <FilterChip active={genre === 'all'} onClick={() => setGenre('all')}>
              All <span className="tabular-nums opacity-60">{games.length}</span>
            </FilterChip>
            {genres.map(({ genre: g, games: list }) => {
              const Icon = GENRE_ICONS[g.icon];
              return (
                <FilterChip key={g.slug} active={genre === g.slug} onClick={() => setGenre(g.slug)}>
                  <Icon className="h-3.5 w-3.5" style={{ color: genre === g.slug ? undefined : g.colors[0] }} aria-hidden="true" />
                  {g.name} <span className="tabular-nums opacity-60">{list.length}</span>
                </FilterChip>
              );
            })}
          </div>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <ArrowDownUp className="h-4 w-4 text-subtle" aria-hidden="true" />
          <span className="sr-only">Sort by</span>
          <div role="radiogroup" aria-label="Sort games" className="flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={sort === option.value}
                onClick={() => setSort(option.value)}
                className={`h-8 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky ${
                  sort === option.value ? 'bg-kl-violet text-white shadow' : 'text-subtle hover:text-white'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <GameGrid games={shown} priorityCount={10} newKeys={newKeys} adAfter={10} adType="banner" showGenre={showGenre} />
    </div>
  );
}

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky ${
        active ? 'bg-white text-[#0B1024]' : 'bg-white/[0.06] text-ink ring-1 ring-white/10 hover:bg-white/[0.1]'
      }`}
    >
      {children}
    </button>
  );
}
