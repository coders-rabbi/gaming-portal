"use client";

import { Trophy } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { getLeaderboard, type LeaderboardEntry } from '@/data/leaderboard';

const PREVIEW_COUNT = 3;

/** Gold, silver and bronze for the podium; plain for everyone else. */
const RANK_STYLES = [
  'bg-[#FFD54F] text-[#172554]',
  'bg-[#CBD5E1] text-[#172554]',
  'bg-[#F59E5B] text-[#172554]',
];

interface LeaderboardProps {
  gameSlug: string;
  gameTitle: string;
}

export function Leaderboard({ gameSlug, gameTitle }: LeaderboardProps) {
  const entries = getLeaderboard(gameSlug);

  return (
    <section
      aria-labelledby="leaderboard-heading"
      className="bg-surface rounded-2xl border border-line p-5 space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <Trophy className="w-5 h-5 text-highlight" aria-hidden="true" />
        <h3 id="leaderboard-heading" className="font-display text-xl font-bold uppercase text-ink">
          Leaderboard
        </h3>
      </div>

      <RankList entries={entries.slice(0, PREVIEW_COUNT)} />

      <Dialog>
        <DialogTrigger className="inline-flex items-center justify-center w-full h-10 rounded-full bg-[#FFD54F] text-[#172554] text-xs font-bold uppercase tracking-wider hover:bg-[#FFC928] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          View Leaderboard
        </DialogTrigger>
        <DialogContent className="bg-surface text-ink sm:max-w-md p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold uppercase">
              Leaderboard
            </DialogTitle>
            <DialogDescription className="text-subtle">
              Top players in {gameTitle}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <RankList entries={entries} />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function RankList({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol className="space-y-2">
      {entries.map((entry, index) => (
        <li
          key={entry.name}
          className="flex items-center gap-3 rounded-xl bg-soft px-3 py-2.5"
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
              RANK_STYLES[index] ?? 'bg-soft-2 text-ink'
            }`}
          >
            {index + 1}
          </span>
          <span className="flex-1 min-w-0 truncate text-sm font-semibold text-ink">
            {entry.name}
          </span>
          <span className="text-sm font-mono tabular-nums text-link">
            {entry.score.toLocaleString('en-US')}
          </span>
        </li>
      ))}
    </ol>
  );
}
