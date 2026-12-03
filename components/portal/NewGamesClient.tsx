"use client";

import React, { useMemo, useState } from 'react';
import { Sparkles, SearchX } from 'lucide-react';
import { GAMES } from '@/data/games';
import { CATEGORIES } from '@/data/categories';
import { SearchBar } from '@/components/portal/SearchBar';
import { GameGrid } from '@/components/portal/GameGrid';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { Button } from '@/components/ui/button';

export function NewGamesClient() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const newestGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...GAMES]
      .filter((game) => game.isNew || game.addedDaysAgo <= 15)
      .filter((game) => {
        const matchesCat =
          selectedCategory === 'all' || game.categorySlug === selectedCategory;
        const matchesQuery =
          q.length === 0 ||
          game.title.toLowerCase().includes(q) ||
          game.categoryName.toLowerCase().includes(q) ||
          game.shortDescription.toLowerCase().includes(q);
        return matchesCat && matchesQuery;
      })
      .sort((a, b) => a.addedDaysAgo - b.addedDaysAgo);
  }, [query, selectedCategory]);

  const availableCategorySlugs = new Set(
    GAMES.filter((g) => g.isNew || g.addedDaysAgo <= 15).map((g) => g.categorySlug)
  );
  const relevantCategories = CATEGORIES.filter((cat) =>
    availableCategorySlugs.has(cat.slug)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header Banner */}
      <div className="bg-[#121F4A] rounded-2xl border border-white/10 p-6 sm:p-8 shadow-[0_2px_10px_rgba(23,37,84,0.03)] mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6EE7A8]">
            <Sparkles className="w-4 h-4 text-[#48C78E]" aria-hidden="true" />
            <span>Fresh Releases · Updated Weekly</span>
          </div>
          <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-white">
            New Educational Games
          </h1>
          <p className="text-sm sm:text-base text-[#A7B4D6] max-w-2xl">
            Explore the latest math, logic, science, and creative adventures recently added to BrightPlay.
          </p>
        </div>

        <div className="w-full md:w-80 shrink-0">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search new releases..."
          />
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#FFD54F] text-[#172554]'
              : 'bg-[#121F4A] border border-white/10 text-[#A7B4D6] hover:text-white'
          }`}
        >
          All New Releases
        </button>
        {relevantCategories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-[#FFD54F] text-[#172554]'
                : 'bg-[#121F4A] border border-white/10 text-[#A7B4D6] hover:text-white'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {newestGames.length === 0 ? (
        <div className="bg-[#121F4A] rounded-2xl border border-white/10 py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#243670] text-[#55C8F5] flex items-center justify-center mx-auto mb-4">
            <SearchX className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-xl font-bold text-white">
            No new games match that search
          </h2>
          <p className="mt-2 text-sm text-[#A7B4D6]">
            Clear your search or select All New Releases to see every latest game.
          </p>
          <Button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="mt-5 h-10 px-5 rounded-xl bg-[#FFD54F] text-[#172554]"
          >
            Show All New Games
          </Button>
        </div>
      ) : (
        <GameGrid games={newestGames} columns={4} priorityCount={4} ads={3} />
      )}

      <div className="mt-10">
        <AdvertisementPlaceholder variant="banner" />
      </div>
    </div>
  );
}
