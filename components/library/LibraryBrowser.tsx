"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, FolderOpen, SearchX } from 'lucide-react';
import { SearchBar } from '@/components/portal/SearchBar';
import { Button } from '@/components/ui/button';
import { LibraryGameGrid } from '@/components/library/LibraryGameCard';
import {
  libraryCategoryHref,
  type LibraryCategory,
  type LibraryGame,
} from '@/types/gameLibrary';

const ALL = '__all__';

function normalize(value: string): string {
  return value.toLowerCase().replace(/[-_]+/g, ' ');
}

function searchGames(games: LibraryGame[], query: string): LibraryGame[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return games;
  return games.filter((game) => {
    const haystack = normalize(
      [game.title, game.folder, game.categoryName, game.description ?? '', ...game.tags].join(' '),
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

interface LibraryBrowserProps {
  categories: LibraryCategory[];
  /** Show at most this many games per category row (with a "View all" link). */
  perCategoryLimit?: number;
  initialQuery?: string;
  initialCategory?: string;
  onStateChange?: (state: { query: string; category: string }) => void;
}

export function LibraryBrowser({
  categories,
  perCategoryLimit,
  initialQuery = '',
  initialCategory = ALL,
  onStateChange,
}: LibraryBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(
    categories.some((c) => c.slug === initialCategory) ? initialCategory : ALL,
  );

  const allGames = useMemo(() => categories.flatMap((c) => c.games), [categories]);
  const scopedCategories = category === ALL ? categories : categories.filter((c) => c.slug === category);
  const isSearching = query.trim().length > 0;

  const results = useMemo(
    () => searchGames(scopedCategories.flatMap((c) => c.games), query),
    [scopedCategories, query],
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
      <div className="bg-surface rounded-2xl border border-line py-14 px-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-soft-2 text-link flex items-center justify-center mx-auto mb-4">
          <FolderOpen className="w-6 h-6" aria-hidden="true" />
        </div>
        <h3 className="font-heading text-xl font-bold text-ink">No games found yet</h3>
        <p className="mt-2 text-sm text-subtle max-w-md mx-auto">
          Add a game folder with an <code className="font-mono">index.html</code> inside{' '}
          <code className="font-mono">public/games/&lt;category&gt;/</code> and it will show up here.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="bg-surface rounded-2xl border border-line p-4 sm:p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] mb-8">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <div className="flex-1 max-w-xl">
            <SearchBar
              value={query}
              onChange={(val) => update({ query: val })}
              placeholder={`Search ${allGames.length} games by name or category...`}
              ariaLabel="Search all games"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter by category"
            className="flex items-center gap-1 p-1 bg-soft rounded-lg border border-line overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[{ slug: ALL, name: 'All', count: allGames.length }, ...categories.map((c) => ({ slug: c.slug, name: c.name, count: c.games.length }))].map(
              (item) => {
                const active = category === item.slug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => update({ category: item.slug })}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'bg-[#FFD54F] text-[#172554] shadow-xs' : 'text-subtle hover:text-ink'
                    }`}
                  >
                    {item.name}
                    <span className="ml-1.5 font-mono tabular-nums opacity-70">{item.count}</span>
                  </button>
                );
              },
            )}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isSearching ? (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <div className="mb-4 flex items-center justify-between text-xs sm:text-sm text-subtle">
              <span>
                <strong className="text-ink font-mono tabular-nums">{results.length}</strong>{' '}
                {results.length === 1 ? 'game matches' : 'games match'} &ldquo;{query.trim()}&rdquo;
              </span>
              <button type="button" onClick={reset} className="font-semibold text-link hover:underline cursor-pointer">
                Clear search
              </button>
            </div>

            {results.length === 0 ? (
              <div className="bg-surface rounded-2xl border border-line py-14 px-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-soft-2 text-link flex items-center justify-center mx-auto mb-4">
                  <SearchX className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-heading text-xl font-bold text-ink">No matching games found</h3>
                <p className="mt-2 text-sm text-subtle max-w-md mx-auto">
                  Try a different keyword or clear the filters to see every game.
                </p>
                <Button
                  type="button"
                  onClick={reset}
                  className="mt-6 h-10 px-5 rounded-xl bg-[#FFD54F] text-[#172554] hover:bg-[#FFC928]"
                >
                  Reset Search
                </Button>
              </div>
            ) : (
              <LibraryGameGrid games={results} priorityCount={4} ads={3} />
            )}
          </motion.div>
        ) : (
          <motion.div
            key={`groups-${category}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-10 sm:space-y-12"
          >
            {scopedCategories.map((cat, catIdx) => {
              const shown = perCategoryLimit ? cat.games.slice(0, perCategoryLimit) : cat.games;
              return (
                <section key={cat.slug} aria-labelledby={`lib-cat-${cat.slug}`}>
                  <div className="flex items-end justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <h3
                        id={`lib-cat-${cat.slug}`}
                        className="font-heading text-xl sm:text-2xl font-bold text-ink truncate"
                      >
                        {cat.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-subtle mt-0.5">
                        <span className="font-mono tabular-nums">{cat.games.length}</span>{' '}
                        {cat.games.length === 1 ? 'game' : 'games'}
                        {cat.description ? ` · ${cat.description}` : ''}
                      </p>
                    </div>
                    <Link
                      href={libraryCategoryHref(cat.slug)}
                      className="group/link inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline whitespace-nowrap shrink-0"
                    >
                      View all
                      <ArrowRight className="w-4 h-4 transition-transform group-hover/link:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>
                  <LibraryGameGrid
                    games={shown}
                    priorityCount={catIdx === 0 ? 4 : 0}
                    showCategory={false}
                  />
                </section>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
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
  const urlQuery = initial.query;
  const urlCategory = initial.category;

  return (
    <LibraryBrowser
      categories={categories}
      initialQuery={urlQuery}
      initialCategory={urlCategory}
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
