"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Search, TrendingUp, X } from 'lucide-react';
import { useLibrary } from '@/components/library/LibraryProvider';
import { LibraryThumbnail } from '@/components/library/LibraryThumbnail';
import { genresWithGames, searchGames, subjectsWithGames } from '@/lib/collections';
import { gameKey, libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

const MAX_RESULTS = 6;

/** Search suggestions people can tap: only names that actually return games. */
function useSuggestions(games: LibraryGame[]) {
  return useMemo(() => {
    const genres = genresWithGames(games).map((g) => g.genre.name);
    const subjects = subjectsWithGames(games).map((s) => s.name);
    return [...new Set([...genres.slice(0, 5), ...subjects.slice(0, 3)])];
  }, [games]);
}

/**
 * Header game search with an instant results dropdown. Enter (with nothing
 * highlighted) opens the full results page at /search?q=.
 */
export function SearchBox({ className = '', autoFocus = false }: { className?: string; autoFocus?: boolean }) {
  const { games } = useLibrary();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const suggestions = useSuggestions(games);

  const trimmed = query.trim();
  const results = useMemo(() => searchGames(games, trimmed).slice(0, MAX_RESULTS), [games, trimmed]);

  // Close the dropdown when navigating
  useEffect(() => {
    setOpen(false);
    setHighlight(-1);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const goToSearch = (q: string) => {
    if (!q) return;
    setOpen(false);
    inputRef.current?.blur();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const goToGame = (game: LibraryGame) => {
    setOpen(false);
    setQuery('');
    router.push(libraryGameHref(game));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!trimmed || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? results.length - 1 : h - 1));
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (highlight >= 0 && results[highlight]) goToGame(results[highlight]);
    else goToSearch(trimmed);
  };

  const showPanel = open && (trimmed.length > 0 || suggestions.length > 0);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <form role="search" onSubmit={onSubmit} className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={`Search ${games.length} games…`}
          aria-label="Search for games"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlight >= 0 ? `${listId}-${highlight}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          className="h-11 w-full rounded-full border border-white/10 bg-white/[0.06] pl-11 pr-10 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-subtle/80 transition-colors hover:bg-white/[0.08] focus:border-kl-violet focus:bg-[#151B33] focus:outline-none focus:ring-4 focus:ring-kl-violet/20 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-subtle hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </form>

      {showPanel && (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-white/10 bg-[#161D36] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]">
          {trimmed ? (
            results.length > 0 ? (
              <>
                <ul id={listId} role="listbox" aria-label="Matching games" className="p-2">
                  {results.map((game, idx) => (
                    <li
                      key={gameKey(game)}
                      id={`${listId}-${idx}`}
                      role="option"
                      aria-selected={idx === highlight}
                    >
                      <button
                        type="button"
                        onClick={() => goToGame(game)}
                        onMouseEnter={() => setHighlight(idx)}
                        className={`flex w-full items-center gap-3 rounded-xl p-1.5 pr-3 text-left transition-colors cursor-pointer ${
                          idx === highlight ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className="relative h-10 w-[71px] shrink-0 overflow-hidden rounded-lg">
                          <LibraryThumbnail game={game} zoomOnHover={false} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-white">{game.title}</span>
                          <span className="block truncate text-xs text-subtle">{game.categoryName}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => goToSearch(trimmed)}
                  className="flex w-full items-center justify-between border-t border-white/[0.06] px-4 py-3 text-sm font-bold text-kl-sky hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="truncate">See all results for &ldquo;{trimmed}&rdquo;</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </>
            ) : (
              <p id={listId} className="px-4 py-5 text-sm text-subtle">
                No games match &ldquo;{trimmed}&rdquo;. Try a category like{' '}
                <span className="font-bold text-white">{suggestions[0] ?? 'Puzzle'}</span>.
              </p>
            )
          ) : (
            <div id={listId} className="p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-subtle">
                <TrendingUp className="h-3.5 w-3.5 text-kl-orange" aria-hidden="true" />
                Try searching
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => goToSearch(term)}
                    className="rounded-full bg-white/[0.06] px-3 py-1.5 text-sm font-bold text-ink ring-1 ring-white/10 transition-colors hover:bg-kl-violet hover:ring-kl-violet cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
