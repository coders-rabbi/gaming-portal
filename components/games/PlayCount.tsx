"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { formatPlayCount, gameStatsService } from "@/services/game-stats";

/**
 * "👥 0.2k" over a game card: how many times the game was played. Shows
 * nothing until the counts arrive, or at all if the server cannot be reached.
 */
export function PlayCount({ gameKey, className = "" }: { gameKey: string; className?: string }) {
  const [plays, setPlays] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    gameStatsService
      .getPlayCounts()
      .then((counts) => {
        if (alive) setPlays(counts[gameKey] ?? 0);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [gameKey]);

  if (plays === null) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-extrabold text-white ring-1 ring-white/15 backdrop-blur-sm ${className}`}
      title={`Played ${plays.toLocaleString("en-US")} ${plays === 1 ? "time" : "times"}`}
    >
      <Users className="h-3 w-3 text-kl-sky" aria-hidden="true" />
      <span className="sr-only">Played </span>
      {formatPlayCount(plays)}
      <span className="sr-only"> times</span>
    </span>
  );
}
