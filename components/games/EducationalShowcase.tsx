"use client";

import { useMemo, useState } from 'react';
import { GraduationCap, LayoutGrid } from 'lucide-react';
import { GameShelf } from '@/components/games/GameShelf';
import { SUBJECT_ICONS } from '@/components/games/icons';
import type { Subject } from '@/data/collections';
import { subjectGames } from '@/lib/collections';
import type { LibraryGame } from '@/types/gameLibrary';

interface EducationalShowcaseProps {
  /** Games shown under "All" (the educational category). */
  games: LibraryGame[];
  /** Every game, so a subject can include learning games from other categories. */
  allGames: LibraryGame[];
  subjects: Subject[];
  href: string;
  newKeys: string[];
}

/** "Educational Games" with subject chips (Mathematics, Science, ...) that filter the row. */
export function EducationalShowcase({ games, allGames, subjects, href, newKeys }: EducationalShowcaseProps) {
  const [subject, setSubject] = useState<string>('all');
  const shown = useMemo(
    () => (subject === 'all' ? games : subjectGames(allGames, subject)),
    [subject, games, allGames],
  );

  const chips = (
    <div
      role="group"
      aria-label="Filter learning games by subject"
      className="no-scrollbar -mx-4 mb-3.5 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
    >
      <Chip active={subject === 'all'} onClick={() => setSubject('all')} color="#F8FAFC" label="All">
        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
      </Chip>
      {subjects.map((s) => {
        const Icon = SUBJECT_ICONS[s.icon];
        return (
          <Chip key={s.slug} active={subject === s.slug} onClick={() => setSubject(s.slug)} color={s.color} label={s.name}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </Chip>
        );
      })}
    </div>
  );

  return (
    <div className="relative rounded-3xl bg-gradient-to-br from-[#16233F] via-[#141C35] to-[#14203A] p-4 sm:p-5 ring-1 ring-kl-lime/15">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(40rem_14rem_at_0%_0%,rgba(163,230,53,0.10),transparent_60%)]"
      />
      <GameShelf
        id="educational-heading"
        className="relative"
        icon={<GraduationCap className="h-8 w-8 text-kl-lime drop-shadow-[0_4px_10px_rgba(163,230,53,0.35)]" />}
        title="Educational"
        accent="Games"
        tone="lime"
        subtitle="Play, Discover and Learn!"
        href={href}
        games={shown}
        newKeys={newKeys}
        toolbar={chips}
      />
    </div>
  );
}

function Chip({
  active,
  onClick,
  color,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  color: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky ${
        active
          ? 'bg-white text-[#0B1024] shadow-[0_6px_16px_-6px_rgba(255,255,255,0.5)]'
          : 'bg-white/[0.06] text-ink ring-1 ring-white/10 hover:bg-white/[0.1]'
      }`}
    >
      <span style={{ color: active ? '#0B1024' : color }} className="flex">
        {children}
      </span>
      {label}
    </button>
  );
}
