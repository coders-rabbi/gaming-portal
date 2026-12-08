"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { gameKey, type LibraryCategory, type LibraryGame } from '@/types/gameLibrary';

interface LibraryContextValue {
  categories: LibraryCategory[];
  games: LibraryGame[];
  /** Look up a game by its key ("<category>/<game>"). */
  findGame: (key: string) => LibraryGame | undefined;
}

const LibraryContext = createContext<LibraryContextValue>({
  categories: [],
  games: [],
  findGame: () => undefined,
});

/** Makes the discovered game library (scanned on the server) available to client components. */
export function LibraryProvider({
  categories,
  children,
}: {
  categories: LibraryCategory[];
  children: React.ReactNode;
}) {
  const value = useMemo(() => {
    const games = categories.flatMap((c) => c.games);
    const byKey = new Map(games.map((g) => [gameKey(g), g]));
    return { categories, games, findGame: (key: string) => byKey.get(key) };
  }, [categories]);

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  return useContext(LibraryContext);
}
