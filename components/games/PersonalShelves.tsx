"use client";

import { Clock3, Heart } from 'lucide-react';
import { GameShelf } from '@/components/games/GameShelf';
import { useLibrary } from '@/components/library/LibraryProvider';
import { usePortal } from '@/components/portal/PortalProvider';
import type { LibraryGame } from '@/types/gameLibrary';

/**
 * "Recently Played" and "Your Favorites" from this browser's saved data.
 * Nothing renders for a first-time visitor, so no empty rows.
 */
export function PersonalShelves({ className = '' }: { className?: string }) {
  const { hydrated, recentPlays, favorites } = usePortal();
  const { findGame } = useLibrary();
  if (!hydrated) return null;

  const recent = recentPlays.map((r) => findGame(r.gameSlug)).filter((g): g is LibraryGame => !!g);
  const favs = favorites.map((key) => findGame(key)).filter((g): g is LibraryGame => !!g);
  if (recent.length === 0 && favs.length === 0) return null;

  return (
    <div className={`space-y-9 ${className}`}>
      {recent.length > 0 && (
        <GameShelf
          id="recent-heading"
          icon={<Clock3 className="h-7 w-7 text-kl-sky" />}
          title="Recently"
          accent="Played"
          tone="sky"
          href="/learner-dashboard?tab=recent"
          games={recent}
          variant="compact"
        />
      )}
      {favs.length > 0 && (
        <GameShelf
          id="favorites-heading"
          icon={<Heart className="h-7 w-7 fill-kl-pink text-kl-pink" />}
          title="Your"
          accent="Favorites"
          tone="orange"
          href="/learner-dashboard?tab=favorites"
          games={favs}
          variant="compact"
        />
      )}
    </div>
  );
}
