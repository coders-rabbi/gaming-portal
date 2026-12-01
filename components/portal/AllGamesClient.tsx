"use client";

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SearchX } from 'lucide-react';
import { GAMES } from '@/data/games';
import { CATEGORIES } from '@/data/categories';
import { SearchBar } from '@/components/portal/SearchBar';
import { GameCard } from '@/components/portal/GameCard';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AgeGroup } from '@/types/portal';

type SortOption = 'popular' | 'newest' | 'az';

const INITIAL_VISIBLE = 9;
const LOAD_STEP = 6;

export function AllGamesClient() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const initialSortParam = searchParams.get('sort');
  const initialSort: SortOption =
    initialSortParam === 'newest' || initialSortParam === 'az' ? initialSortParam : 'popular';

  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAge, setSelectedAge] = useState<AgeGroup>('All');
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = GAMES.filter((game) => {
      const matchesCategory =
        selectedCategory === 'all' || game.categorySlug === selectedCategory;
      const matchesAge =
        selectedAge === 'All' || game.ageGroupBucket === selectedAge;
      const matchesQuery =
        q.length === 0 ||
        game.title.toLowerCase().includes(q) ||
        game.categoryName.toLowerCase().includes(q) ||
        game.shortDescription.toLowerCase().includes(q);

      return matchesCategory && matchesAge && matchesQuery;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'popular') return b.playCount - a.playCount;
      if (sortBy === 'newest') return a.addedDaysAgo - b.addedDaysAgo;
      return a.title.localeCompare(b.title);
    });
  }, [query, selectedCategory, selectedAge, sortBy]);

  const visibleGames = filteredGames.slice(0, visibleCount);
  const hasMore = visibleCount < filteredGames.length;

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedAge('All');
    setSortBy('popular');
    setVisibleCount(INITIAL_VISIBLE);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Page Heading */}
      <div className="mb-8">
        <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#172554]">
          All Educational Games
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#64748B] max-w-2xl">
          Browse our full collection of child-friendly learning games across math, science, puzzles, words, memory, and creative play.
        </p>
      </div>

      {/* Controls Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex-1 max-w-xl">
            <SearchBar
              value={query}
              onChange={(val) => {
                setQuery(val);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              placeholder="Search by game name, topic, or skill..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Age Group Selector */}
            <div className="flex items-center gap-1 p-1 bg-[#F5F8FF] rounded-lg border border-[#E2E8F0]">
              {(['All', '5-7', '8-11', '12-15'] as AgeGroup[]).map((age) => (
                <button
                  key={age}
                  type="button"
                  onClick={() => {
                    setSelectedAge(age);
                    setVisibleCount(INITIAL_VISIBLE);
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedAge === age
                      ? 'bg-[#3563E9] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#172554]'
                  }`}
                >
                  {age === 'All' ? 'All Ages' : `Ages ${age}`}
                </button>
              ))}
            </div>

            {/* Sort Select */}
            <Select
              value={sortBy}
              onValueChange={(val) => setSortBy((val as SortOption) ?? 'popular')}
            >
              <SelectTrigger
                aria-label="Sort games"
                className="w-[155px] h-10 rounded-xl bg-white border-[#DCE5F2] text-sm font-medium text-[#172554]"
              >
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Most Popular</SelectItem>
                <SelectItem value="newest">Newest Added</SelectItem>
                <SelectItem value="az">Title: A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setVisibleCount(INITIAL_VISIBLE);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#172554] text-white'
                : 'bg-[#F5F8FF] text-[#64748B] hover:text-[#172554] hover:bg-[#E8F1FF]'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#3563E9] text-white'
                  : 'bg-[#F5F8FF] text-[#64748B] hover:text-[#172554] hover:bg-[#E8F1FF]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content + Sidebar Ad */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs sm:text-sm text-[#64748B]">
            <span>
              Showing <strong className="text-[#172554] font-mono tabular-nums">{visibleGames.length}</strong> of{' '}
              <strong className="text-[#172554] font-mono tabular-nums">{filteredGames.length}</strong> games
            </span>
            {(query || selectedCategory !== 'all' || selectedAge !== 'All') && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#3563E9] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          {filteredGames.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#E8F1FF] text-[#3563E9] flex items-center justify-center mx-auto mb-4">
                <SearchX className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-xl font-bold text-[#172554]">
                No matching games found
              </h2>
              <p className="mt-2 text-sm text-[#64748B] max-w-md mx-auto">
                Try searching a different keyword like Math, Science, Puzzle, or clear your active filters to explore all games.
              </p>
              <Button
                type="button"
                onClick={resetFilters}
                className="mt-6 h-10 px-5 rounded-xl bg-[#3563E9] text-white hover:bg-[#2851CC]"
              >
                Reset All Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {visibleGames.slice(0, 6).map((game, idx) => (
                  <GameCard key={game.id} game={game} index={idx} priority={idx < 3} />
                ))}
              </div>

              {/* Game Listing Inline Ad Placeholder */}
              {visibleGames.length > 3 && (
                <div className="my-7">
                  <AdvertisementPlaceholder variant="listing" />
                </div>
              )}

              {visibleGames.length > 6 && (
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {visibleGames.slice(6).map((game, idx) => (
                    <GameCard key={game.id} game={game} index={idx} />
                  ))}
                </div>
              )}

              {hasMore && (
                <div className="mt-9 text-center">
                  <Button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + LOAD_STEP)}
                    variant="outline"
                    className="h-11 px-7 rounded-xl border-[#3563E9] text-[#3563E9] hover:bg-[#3563E9] hover:text-white font-semibold transition-colors cursor-pointer"
                  >
                    Load More Games
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="xl:col-span-3 space-y-6">
          <AdvertisementPlaceholder variant="sidebar" />
        </div>
      </div>
    </div>
  );
}
