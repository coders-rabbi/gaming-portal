/**
 * How many times each game was played. Server side: kiduland-server module
 * game-stats. The counts are read once per page load and shared by every card.
 */
import { api } from "@/lib/api/client";
import { visitorId } from "@/services/presence";

export type PlayCounts = Record<string, number>;

let cached: Promise<PlayCounts> | null = null;

export const gameStatsService = {
  /** Every game's play count, keyed by "<category>/<slug>". Fetched once per page load. */
  getPlayCounts(): Promise<PlayCounts> {
    if (!cached) {
      cached = api
        .get<{ data?: PlayCounts }>("/game-stats")
        .then((res) => res.data ?? {})
        .catch((err) => {
          // Let a later card try again (e.g. the server was briefly down)
          cached = null;
          throw err;
        });
    }
    return cached;
  },

  /** Counts one play of a game. The server ignores quick repeats from the same browser. */
  recordPlay: (game: string): Promise<unknown> =>
    api.post("/game-stats/play", { game, visitorId: visitorId() }),
};

/** 7 → "7", 245 → "0.2k", 1530 → "1.5k", 12400 → "12k", 2_300_000 → "2.3M". */
export function formatPlayCount(n: number): string {
  if (n < 100) return String(n);
  const short = (v: number) => (v < 10 ? v.toFixed(1).replace(/\.0$/, "") : String(Math.floor(v)));
  if (n < 1_000_000) return `${short(Math.floor(n / 100) / 10)}k`;
  return `${short(Math.floor(n / 100_000) / 10)}M`;
}
