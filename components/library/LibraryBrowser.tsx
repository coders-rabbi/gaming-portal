"use client";

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowDownUp, FolderOpen, Search, SearchX, X } from 'lucide-react';
import { GameGrid } from '@/components/games/GameGrid';
import { FilterChip } from '@/components/games/CollectionView';
import { newGameKeys, searchGames, sortGames, SORT_OPTIONS, type SortKey } from '@/lib/collections';
import type { LibraryCategory } from '@/types/gameLibrary';

const ALL = '__all__';

interface LibraryBrowserProps {
  categories: LibraryCategory[];
  initialQuery?: string;
  initialCategory?: string;
  onStateChange?: (state: { query: string; category: string }) => void;
}

/** All Games: inline search, category chips and sorting over one responsive grid. */
export function LibraryBrowser({
  categories,
  initialQuery = '',
  initialCategory = ALL,
  onStateChange,
}: LibraryBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(
    categories.some((c) => c.slug === initialCategory) ? initialCategory : ALL,
  );
  const [sort, setSort] = useState<SortKey>('featured');

  const allGames = useMemo(() => categories.flatMap((c) => c.games), [categories]);
  const newKeys = useMemo(() => [...newGameKeys(allGames)], [allGames]);
  const scoped = useMemo(
    () => (category === ALL ? allGames : categories.find((c) => c.slug === category)?.games ?? []),
    [category, categories, allGames],
  );
  const trimmed = query.trim();
  const results = useMemo(
    () => sortGames(trimmed ? searchGames(scoped, trimmed) : scoped, sort),
    [scoped, trimmed, sort],
  );

  const update = (next: { query?: string; category?: string }) => {
    const q = next.query ?? query;
    const c = next.category ?? category;
    if (next.query !== undefined) setQuery(q);
    if (next.category !== undefined) setCategory(c);
    onStateChange?.({ query: q, category: c });
  };

  const reset = () => update({ query: '', category: ALL });

  if (allGames.length === 0) {
    return (
      <EmptyState icon={<FolderOpen className="h-7 w-7" aria-hidden="true" />} title="No games found yet">
        Add a game folder with an <code className="font-mono">index.html</code> inside{' '}
        <code className="font-mono">public/games/&lt;category&gt;/</code> and it will show up here.
      </EmptyState>
    );
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3">
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder={`Filter ${allGames.length} games by name, genre or subject…`}
            aria-label="Filter games"
            className="h-11 w-full rounded-full border border-white/10 bg-white/[0.06] pl-11 pr-10 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-subtle/80 focus:border-kl-violet focus:outline-none focus:ring-4 focus:ring-kl-violet/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear filter"
              onClick={() => update({ query: '' })}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-subtle hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter by category"
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
          >
            {[{ slug: ALL, name: 'All Games', count: allGames.length }, ...categories.map((c) => ({ slug: c.slug, name: c.name, count: c.games.length }))].map(
              (item) => (
                <FilterChip key={item.slug} active={category === item.slug} onClick={() => update({ category: item.slug })}>
                  {item.name} <span className="tabular-nums opacity-60">{item.count}</span>
                </FilterChip>
              ),
            )}
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <ArrowDownUp className="h-4 w-4 text-subtle" aria-hidden="true" />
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
      </div>

      {trimmed && (
        <p className="mb-3 text-sm text-subtle" aria-live="polite">
          <strong className="text-ink">{results.length}</strong> {results.length === 1 ? 'game matches' : 'games match'}{' '}
          &ldquo;{trimmed}&rdquo;
        </p>
      )}

      {results.length === 0 ? (
        <EmptyState icon={<SearchX className="h-7 w-7" aria-hidden="true" />} title="No matching games">
          Try a different word, or{' '}
          <button type="button" onClick={reset} className="cursor-pointer font-bold text-kl-sky hover:underline">
            show every game
          </button>
          .
        </EmptyState>
      ) : (
        <GameGrid games={results} priorityCount={10} newKeys={newKeys} adAfter={10} adType="banner" />
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl bg-surface/70 px-6 py-14 text-center ring-1 ring-white/[0.06]">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-kl-violet/15 text-[#C4B5FD]">
        {icon}
      </div>
      <h2 className="font-heading text-xl font-bold text-white">{title}</h2>
      {children && <p className="mx-auto mt-2 max-w-md text-sm text-subtle">{children}</p>}
    </div>
  );
}

/** Library browser whose search and category filter live in the URL (?q=&category=). */
export function LibraryBrowserWithUrl({ categories }: { categories: LibraryCategory[] }) {
  const searchParams = useSearchParams();
  // Read once on mount; afterwards the browser owns the state and mirrors it into the URL.
  const [initial] = useState(() => ({
    query: searchParams.get('q') ?? '',
    category: searchParams.get('category') ?? ALL,
  }));

  return (
    <LibraryBrowser
      categories={categories}
      initialQuery={initial.query}
      initialCategory={initial.category}
      onStateChange={({ query, category }) => {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (category !== ALL) params.set('category', category);
        const qs = params.toString();
        window.history.replaceState(null, '', qs ? `/games?${qs}` : '/games');
      }}
    />
  );
}
