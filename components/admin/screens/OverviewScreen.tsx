"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clapperboard,
  Gamepad2,
  History,
  PlayCircle,
  Radio,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { useLibrary } from '@/components/library/LibraryProvider';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { AdminPageHeader, EmptyState, Panel, useAdminData } from '@/components/admin/ui';
import { timeAgo } from '@/lib/admin/format';
import { adminOverviewService } from '@/services/admin-content';
import type { AdminActivity, AdminActivityKind } from '@/types/admin';

/** How often the live users card asks the server again. */
const LIVE_REFRESH_MS = 30 * 1000;

const ACTIVITY_STYLE: Record<AdminActivityKind, { icon: LucideIcon; tint: string }> = {
  game: { icon: Gamepad2, tint: 'bg-kl-sky/15 text-kl-sky' },
  course: { icon: Clapperboard, tint: 'bg-kl-lime/15 text-kl-lime' },
  lesson: { icon: PlayCircle, tint: 'bg-kl-orange/15 text-kl-orange' },
  learner: { icon: UsersRound, tint: 'bg-kl-pink/15 text-kl-pink' },
};

export function OverviewScreen() {
  const { admin } = useAdminAuth();
  const { categories, games } = useLibrary();

  const load = useCallback(
    () =>
      Promise.all([
        adminOverviewService.stats({ games: games.length, categories: categories.length }),
        adminOverviewService.activity(8),
      ]),
    [games.length, categories.length],
  );
  const { data, error, loading } = useAdminData(load);
  const [stats, serverActivity] = data ?? [];
  const liveUsers = useLiveUsers();

  // Games joining the library show up as activity too (dates from data/collections.ts)
  const activity = useMemo(() => {
    const gameEvents: AdminActivity[] = games
      .filter((g) => g.addedAt)
      .map((g) => ({
        id: `game-${g.categorySlug}-${g.slug}`,
        kind: 'game',
        title: `Game added: ${g.title}`,
        detail: g.categoryName,
        at: g.addedAt as string,
      }));
    return [...(serverActivity ?? []), ...gameEvents]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8);
  }, [games, serverActivity]);

  const byCategory = useMemo(
    () => [...categories].sort((a, b) => b.games.length - a.games.length),
    [categories],
  );
  const maxInCategory = Math.max(1, ...byCategory.map((c) => c.games.length));

  return (
    <>
      <AdminPageHeader
        eyebrow="Dashboard"
        title={`Welcome back${admin ? `, ${admin.name.split(' ')[0]}` : ''}`}
        description="A quick look at KiduLand."
      />

      {error && (
        <p role="alert" className="mb-6 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          Could not load the overview: {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <LiveUsersCard value={liveUsers} />
        <StatCard
          icon={Gamepad2}
          tint="from-kl-sky/25 text-kl-sky"
          label="Games"
          value={stats?.games ?? games.length}
          sub={`${stats?.categories ?? categories.length} categories`}
        />
        <StatCard
          icon={Clapperboard}
          tint="from-kl-lime/25 text-kl-lime"
          label="Video courses"
          value={loading ? undefined : (stats?.courses ?? '—')}
          sub={stats ? `${stats.publishedCourses} published` : 'All age groups'}
        />
        <StatCard
          icon={PlayCircle}
          tint="from-kl-orange/25 text-kl-orange"
          label="Video lessons"
          value={loading ? undefined : (stats?.videos ?? '—')}
          sub="Across every course"
        />
        <StatCard
          icon={UsersRound}
          tint="from-kl-pink/25 text-kl-pink"
          label="Learners"
          value={loading ? undefined : (stats?.learners ?? '—')}
          sub="Registered accounts"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Recent activity" description="Latest changes.">
          {loading ? (
            <ul className="space-y-3" aria-hidden="true">
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="kl-skeleton h-14 rounded-xl" />
              ))}
            </ul>
          ) : activity.length === 0 ? (
            <EmptyState icon={History} title="Nothing yet">
              New games and courses will show up here.
            </EmptyState>
          ) : (
            <ol className="divide-y divide-white/[0.06]">
              {activity.map((item) => {
                const style = ACTIVITY_STYLE[item.kind];
                const Icon = style.icon;
                return (
                  <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.tint}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                      {item.detail && <p className="truncate text-xs text-subtle">{item.detail}</p>}
                    </div>
                    <time dateTime={item.at} className="shrink-0 text-xs text-subtle">
                      {timeAgo(item.at)}
                    </time>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>

        <Panel title="Games by category">
          <ul className="space-y-3">
            {byCategory.map((c) => (
              <li key={c.slug}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-semibold text-ink">{c.name}</span>
                  <span className="tabular-nums text-subtle">{c.games.length}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-kl-sky"
                    style={{ width: `${(c.games.length / maxInCategory) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

/** Live user count, asked again every 30 seconds. `null` = could not load. */
function useLiveUsers(): number | null | undefined {
  const [count, setCount] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    const load = () =>
      adminOverviewService.liveUsers().then(
        (n) => alive && setCount(n),
        () => alive && setCount(null),
      );
    load();
    const timer = window.setInterval(load, LIVE_REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  return count;
}

function LiveUsersCard({ value }: { value: number | null | undefined }) {
  return (
    <div className="col-span-2 rounded-2xl border border-line bg-surface p-4 sm:p-5 xl:col-span-1">
      <div className="flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-kl-lime/25 to-transparent text-kl-lime">
          <Radio className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-kl-lime/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-kl-lime">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-kl-lime opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-kl-lime" />
          </span>
          Live
        </span>
      </div>
      <p className="mt-4 text-sm font-semibold text-subtle">Live users</p>
      {value === undefined ? (
        <span className="kl-skeleton mt-1 block h-9 w-16 rounded-lg" aria-hidden="true" />
      ) : (
        <p aria-live="polite" className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">
          {value ?? '—'}
        </p>
      )}
      <p className="mt-1 truncate text-xs text-subtle">On the website right now</p>
    </div>
  );
}

function StatCard({
  icon: Icon,
  tint,
  label,
  value,
  sub,
}: {
  icon: LucideIcon;
  tint: string;
  label: string;
  value?: number | string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br to-transparent ${tint}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-semibold text-subtle">{label}</p>
      {value === undefined ? (
        <span className="kl-skeleton mt-1 block h-9 w-16 rounded-lg" aria-hidden="true" />
      ) : (
        <p className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">{value}</p>
      )}
      <p className="mt-1 truncate text-xs text-subtle">{sub}</p>
    </div>
  );
}
