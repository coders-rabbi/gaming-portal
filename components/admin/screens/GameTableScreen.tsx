'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Gamepad2, Plus, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useLibrary } from '@/components/library/LibraryProvider';
import { AdminPageHeader, EmptyState } from '@/components/admin/ui';
import { gameKey, libraryGameHref } from '@/types/gameLibrary';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky';
const HEAD = 'px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-subtle';
const SCREEN = { portrait: 'Portrait', landscape: 'Landscape' };

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export function GameTableScreen() {
  const { games } = useLibrary();
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return games;
    return games.filter((g) => [g.title, g.slug, g.categoryName, ...g.tags].some((v) => v.toLowerCase().includes(q)));
  }, [games, query]);

  return (
    <>
      <AdminPageHeader
        title="Games"
        description="Every game on KiduLand."
        actions={
          <Link
            href="/admin/game/add"
            className={`inline-flex h-11 items-center gap-2 rounded-xl bg-kl-violet px-5 text-sm font-semibold text-white hover:bg-[#9D74F8] ${RING}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add game
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-subtle" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search games"
            placeholder="Search by name, category or tag"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-xl border-line-strong bg-surface pl-10"
          />
        </div>
        <p role="status" className="text-sm tabular-nums text-subtle">
          {visible.length} of {games.length} games
        </p>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={Gamepad2} title="No game found">
          Try another search.
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <table className="w-full table-fixed text-left">
            <thead className="border-b border-line">
              <tr>
                <th scope="col" className={HEAD}>Game</th>
                <th scope="col" className={`${HEAD} hidden w-36 md:table-cell`}>Category</th>
                <th scope="col" className={`${HEAD} hidden w-32 xl:table-cell`}>Screen</th>
                <th scope="col" className={`${HEAD} hidden w-36 xl:table-cell`}>Added</th>
                <th scope="col" className={`${HEAD} w-20 text-right`}>View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {visible.map((game) => (
                <tr key={gameKey(game)} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-kl-violet/30 to-kl-sky/20">
                        {game.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- small table thumbnail, any format (svg too)
                          <img src={game.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <Gamepad2 className="h-5 w-5 text-white/70" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">{game.title}</p>
                        <p className="truncate text-xs text-subtle md:hidden">{game.categoryName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden truncate px-4 py-3 text-sm text-subtle md:table-cell">{game.categoryName}</td>
                  <td className="hidden px-4 py-3 text-sm text-subtle xl:table-cell">
                    {game.orientation ? SCREEN[game.orientation] : 'Any'}
                  </td>
                  <td className="hidden px-4 py-3 text-sm tabular-nums text-subtle xl:table-cell">
                    {formatDate(game.addedAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={libraryGameHref(game)}
                      target="_blank"
                      aria-label={`Open ${game.title} on the site`}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-subtle hover:bg-white/[0.06] hover:text-white ${RING}`}
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
