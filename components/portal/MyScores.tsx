"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { useLibrary } from "@/components/library/LibraryProvider";
import { LibraryThumbnail } from "@/components/library/LibraryThumbnail";
import { gameScoresService, type GameScoreRecord } from "@/services/game-scores";
import { libraryGameHref } from "@/types/gameLibrary";

/** "just now", "5 min ago", "3 h ago", "2 days ago", or a date. */
function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.round(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} ${d === 1 ? "day" : "days"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

type LoadState = "loading" | "ready" | "error";

/**
 * The learner's saved game scores: best score, level, plays and when they
 * last played, from the server (game-scores). `limit` shows only the most
 * recent few, with a "View all" link through `onViewAll`.
 */
export function MyScores({ limit, onViewAll }: { limit?: number; onViewAll?: () => void }) {
  const { findGame } = useLibrary();
  const [scores, setScores] = useState<GameScoreRecord[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  useEffect(() => {
    let alive = true;
    gameScoresService
      .mine()
      .then((rows) => {
        if (!alive) return;
        setScores(rows);
        setState("ready");
      })
      .catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(
    () =>
      scores
        .map((s) => ({ s, game: findGame(s.gameSlug) }))
        .filter((r): r is { s: GameScoreRecord; game: NonNullable<typeof r.game> } => !!r.game),
    [scores, findGame],
  );
  const shown = limit ? rows.slice(0, limit) : rows;

  return (
    <section className="bg-surface rounded-2xl border border-line p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-ink flex items-center gap-2">
            <Trophy className="h-5 w-5 text-kl-yellow" aria-hidden="true" />
            My Scores
          </h2>
          {!limit && (
            <p className="text-sm text-subtle mt-0.5">
              Your best score in every game you finished while logged in.
            </p>
          )}
        </div>
        {limit && onViewAll && rows.length > limit && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-semibold text-link hover:underline cursor-pointer"
          >
            View All
          </button>
        )}
      </div>

      {state === "loading" && (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 rounded-xl kl-skeleton" />
          ))}
        </div>
      )}

      {state === "error" && (
        <p className="text-sm text-subtle">Your scores could not be loaded right now. Please try again later.</p>
      )}

      {state === "ready" && rows.length === 0 && (
        <div className="py-6 text-center space-y-3">
          <p className="text-sm text-subtle">
            No scores yet. Play a game to the end and your best score will be saved here!
          </p>
          <Link
            href="/games"
            className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-kl-violet text-white text-sm font-semibold hover:bg-[#9D74F8]"
          >
            Play a game
          </Link>
        </div>
      )}

      {state === "ready" && shown.length > 0 && (
        <ul className="divide-y divide-line">
          {shown.map(({ s, game }) => (
            <li key={s.gameSlug} className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-20 aspect-video rounded-lg overflow-hidden shrink-0 border border-line">
                  <LibraryThumbnail game={game} />
                </div>
                <div className="min-w-0">
                  <Link
                    href={libraryGameHref(game)}
                    className="font-heading text-sm sm:text-base font-bold text-ink hover:text-link transition-colors truncate block"
                  >
                    {game.title}
                  </Link>
                  <p className="text-xs text-subtle mt-0.5">
                    {s.bestLevel > 0 && <>Level {s.bestLevel} · </>}
                    Played {s.plays} {s.plays === 1 ? "time" : "times"}
                    {s.lastPlayedAt && <> · {timeAgo(s.lastPlayedAt)}</>}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Best</p>
                <p className="font-heading text-xl font-bold text-kl-yellow tabular-nums">
                  {s.bestScore.toLocaleString("en-US")}
                </p>
                <p className="text-[11px] text-subtle tabular-nums">
                  Last: {s.lastScore.toLocaleString("en-US")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
