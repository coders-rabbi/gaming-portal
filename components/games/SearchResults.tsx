"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Flame, Search, SearchX, TrendingUp, X } from 'lucide-react';
import { GameGrid } from '@/components/games/GameGrid';
import { GameCardSkeleton } from '@/components/games/GameCard';
import { GameShelf } from '@/components/games/GameShelf';
import { EmptyState } from '@/components/library/LibraryBrowser';
import { useLibrary } from '@/components/library/LibraryProvider';
import {
  genresWithGames,
  newGameKeys,
  popularGames,
  searchGames,
  subjectsWithGames,
} from '@/lib/collections';

/** /search: a big search field with live results; the query is kept in the URL (?q=). */
export function SearchResults() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const { games } = useLibrary();
  const [query, setQuery] = useState(urlQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastWritten = useRef(urlQuery);

  // Follow the URL when another search (e.g. the header box) changes it
  useEffect(() => {
    if (urlQuery !== lastWritten.current) {
      lastWritten.current = urlQuery;
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  const onChange = (value: string) => {
    setQuery(value);
    const q = value.trim();
    lastWritten.current = q;
    window.history.replaceState(null, '', q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const trimmed = query.trim();
  const results = useMemo(() => searchGames(games, trimmed), [games, trimmed]);
  const newKeys = useMemo(() => [...newGameKeys(games)], [games]);
  const popular = useMemo(() => popularGames(games), [games]);
  const suggestions = useMemo(
    () => [
      ...genresWithGames(games).map((g) => g.genre.name),
      ...subjectsWithGames(games).map((s) => s.name),
    ],
    [games],
  );

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
        className="relative mb-4 max-w-2xl"
      >
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          autoFocus={!urlQuery}
          placeholder="Search games, genres or subjects…"
          aria-label="Search for games"
          enterKeyHint="search"
          className="h-14 w-full rounded-full border border-white/10 bg-white/[0.06] pl-13 pr-12 text-lg font-bold text-ink placeholder:font-semibold placeholder:text-subtle/80 focus:border-kl-violet focus:bg-[#151B33] focus:outline-none focus:ring-4 focus:ring-kl-violet/20 [&::-webkit-search-cancel-button]:hidden"
          style={{ paddingLeft: '3.25rem' }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1.5 text-subtle hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </form>

      <div className="no-scrollbar -mx-4 mb-6 flex items-center gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        <span className="flex shrink-0 items-center gap-1.5 pr-1 text-xs font-extrabold uppercase tracking-[0.12em] text-subtle">
          <TrendingUp className="h-3.5 w-3.5 text-kl-orange" aria-hidden="true" />
          Try
        </span>
        {suggestions.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => onChange(term)}
            aria-pressed={trimmed.toLowerCase() === term.toLowerCase()}
            className={`h-8 shrink-0 cursor-pointer rounded-full px-3 text-sm font-bold transition-colors ${
              trimmed.toLowerCase() === term.toLowerCase()
                ? 'bg-white text-[#0B1024]'
                : 'bg-white/[0.06] text-ink ring-1 ring-white/10 hover:bg-kl-violet hover:ring-kl-violet'
            }`}
          >
            {term}
          </button>
        ))}
      </div>

      {trimmed ? (
        <>
          <p className="mb-3 text-sm text-subtle" aria-live="polite">
            <strong className="text-ink">{results.length}</strong> {results.length === 1 ? 'game' : 'games'} for
            &nbsp;&ldquo;{trimmed}&rdquo;
          </p>
          {results.length > 0 ? (
            <GameGrid games={results} priorityCount={10} newKeys={newKeys} />
          ) : (
            <div className="space-y-10">
              <EmptyState icon={<SearchX className="h-7 w-7" aria-hidden="true" />} title="No games found">
                Check the spelling, try a shorter word, or tap one of the suggestions above.
              </EmptyState>
              <GameShelf
                id="search-popular-heading"
                icon={<Flame className="h-8 w-8 fill-kl-orange/90 text-kl-orange" />}
                title="Popular"
                accent="Games"
                href="/collections/popular"
                games={popular}
                newKeys={newKeys}
              />
            </div>
          )}
        </>
      ) : (
        <GameShelf
          id="search-popular-heading"
          icon={<Flame className="h-8 w-8 fill-kl-orange/90 text-kl-orange" />}
          title="Popular"
          accent="Games"
          href="/collections/popular"
          games={popular}
          newKeys={newKeys}
          priorityCount={5}
        />
      )}
    </div>
  );
}

/** Shown while the search page reads its URL. */
export function SearchResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading search">
      <div className="mb-4 h-14 max-w-2xl rounded-full kl-skeleton" />
      <div className="mb-6 flex gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-8 w-20 rounded-full kl-skeleton" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 min-[1400px]:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <GameCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
