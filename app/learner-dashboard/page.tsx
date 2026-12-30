"use client";

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Clock, Gamepad2, Heart, Save, User } from 'lucide-react';
import { usePortal } from '@/components/portal/PortalProvider';
import { UserSidebar, type DashboardTab } from '@/components/portal/UserSidebar';
import { GameGrid } from '@/components/games/GameGrid';
import { TopUpPanel } from '@/components/portal/TopUpPanel';
import { MyScores } from '@/components/portal/MyScores';
import { LibraryThumbnail } from '@/components/library/LibraryThumbnail';
import { useLibrary } from '@/components/library/LibraryProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { gameKey, libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

const TABS: DashboardTab[] = ['overview', 'scores', 'favorites', 'recent', 'topup', 'profile'];

export default function DashboardPage() {
  // useSearchParams needs a Suspense boundary in a statically rendered page
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const { favorites, recentPlays, profile, updateProfile } = usePortal();
  const { games, findGame } = useLibrary();
  const router = useRouter();
  const requested = useSearchParams().get('tab');
  const activeTab = TABS.find((tab) => tab === requested) ?? 'overview';
  const setActiveTab = (tab: DashboardTab) =>
    router.replace(tab === 'overview' ? '/learner-dashboard' : `/learner-dashboard?tab=${tab}`, { scroll: false });
  const [savedNotice, setSavedNotice] = useState(false);

  const [formName, setFormName] = useState(profile.name);
  const [formGrade, setFormGrade] = useState(profile.gradeLevel);
  const [formSubject, setFormSubject] = useState(profile.favoriteSubject);

  const favoriteGames = useMemo(
    () =>
      favorites
        .map((key) => findGame(key))
        .filter((g): g is LibraryGame => Boolean(g)),
    [favorites, findGame]
  );

  const recentGameEntries = useMemo(
    () =>
      recentPlays
        .map((record) => {
          const game = findGame(record.gameSlug);
          return game ? { ...record, game } : null;
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [recentPlays, findGame]
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: formName.trim() || profile.name,
      gradeLevel: formGrade.trim() || profile.gradeLevel,
      favoriteSubject: formSubject.trim() || profile.favoriteSubject,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-link">Learner Portal</p>
          <h1 className="mt-1 font-display uppercase text-3xl font-bold text-ink">
            Welcome, {profile.name}
          </h1>
          <p className="mt-1 text-sm text-subtle">
            Track your favorite games, recent activity, and learning preferences.
          </p>
        </div>
        <Link
          href="/games"
          className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-kl-violet text-white text-sm font-semibold hover:bg-[#9D74F8] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Discover More Games
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <div className="lg:col-span-3">
          <UserSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            favoritesCount={favoriteGames.length}
            recentCount={recentGameEntries.length}
          />
        </div>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-8">
          {/* Overview Stats */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-surface rounded-xl border border-line p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#55C8F5]/15 text-link flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-subtle">Total Played Games</p>
                    <p className="font-heading text-2xl font-bold text-ink tabular-nums">
                      {profile.totalPlayedCount}
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl border border-line p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#E11D48]/15 text-danger flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-subtle">Favorite Games</p>
                    <p className="font-heading text-2xl font-bold text-ink tabular-nums">
                      {favoriteGames.length}
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl border border-line p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#48C78E]/15 text-success flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-subtle">Recently Played</p>
                    <p className="font-heading text-2xl font-bold text-ink tabular-nums">
                      {recentGameEntries.length}
                    </p>
                  </div>
                </div>
              </div>

              <MyScores limit={4} onViewAll={() => setActiveTab('scores')} />

              {/* Overview Quick Favorites */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-ink">
                    Saved Favorites
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('favorites')}
                    className="text-sm font-semibold text-link hover:underline cursor-pointer"
                  >
                    Manage Favorites
                  </button>
                </div>

                {favoriteGames.length === 0 ? (
                  <div className="bg-surface rounded-xl border border-line p-8 text-center">
                    <p className="text-sm text-subtle">
                      You haven&apos;t favorited any games yet. Tap the favorite button on any game page to save it here!
                    </p>
                  </div>
                ) : (
                  <GameGrid games={favoriteGames.slice(0, 4)} />
                )}
              </section>

              {/* Overview Recent List */}
              <section className="bg-surface rounded-2xl border border-line p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-ink">
                    Recently Played
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('recent')}
                    className="text-sm font-semibold text-link hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>

                <div className="divide-y divide-line">
                  {recentGameEntries.slice(0, 4).map(({ game, playedAtLabel, sessionMinutes }) => (
                    <div
                      key={gameKey(game)}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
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
                            {game.categoryName} · {playedAtLabel} · {sessionMinutes} min
                          </p>
                        </div>
                      </div>
                      <Link
                        href={libraryGameHref(game)}
                        className="px-3.5 py-1.5 rounded-lg bg-soft text-xs font-semibold text-link hover:bg-soft-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        View Game
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'scores' && <MyScores />}

          {activeTab === 'topup' && <TopUpPanel />}

          {/* Favorites Tab */}
          {activeTab === 'favorites' && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-ink">
                    My Favorites
                  </h2>
                  <p className="text-sm text-subtle mt-0.5">
                    Use the favorite button on any game page to add or remove it from your list.
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-link">
                  {favoriteGames.length} saved
                </span>
              </div>

              {favoriteGames.length === 0 ? (
                <div className="bg-surface rounded-2xl border border-line p-12 text-center space-y-4">
                  <Heart className="w-10 h-10 text-subtle/60 mx-auto" aria-hidden="true" />
                  <h3 className="font-heading text-lg font-bold text-ink">
                    No favorite games saved yet
                  </h3>
                  <p className="text-sm text-subtle max-w-md mx-auto">
                    Browse the catalog and use the favorite button on a game page to save games you want to revisit.
                  </p>
                  <Link
                    href="/games"
                    className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-kl-violet text-white text-sm font-semibold"
                  >
                    Browse All Games
                  </Link>
                </div>
              ) : (
                <GameGrid games={favoriteGames} />
              )}
            </section>
          )}

          {/* Recently Played Tab */}
          {activeTab === 'recent' && (
            <section className="bg-surface rounded-2xl border border-line p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-5">
              <div>
                <h2 className="font-heading text-2xl font-bold text-ink">
                  Recently Played
                </h2>
                <p className="text-sm text-subtle mt-0.5">
                  Games you recently previewed or explored on KiduLand.
                </p>
              </div>

              <div className="divide-y divide-line">
                {recentGameEntries.map(({ game, playedAtLabel, sessionMinutes }) => (
                  <div
                    key={gameKey(game)}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-24 aspect-video rounded-xl overflow-hidden shrink-0 border border-line">
                        <LibraryThumbnail game={game} />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={libraryGameHref(game)}
                          className="font-heading text-base font-bold text-ink hover:text-link transition-colors truncate block"
                        >
                          {game.title}
                        </Link>
                        <p className="text-xs sm:text-sm text-subtle mt-0.5">
                          {game.categoryName} · {playedAtLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-subtle">
                        {sessionMinutes} min session
                      </span>
                      <Link
                        href={libraryGameHref(game)}
                        className="px-4 py-2 rounded-xl bg-kl-violet text-white text-xs font-semibold hover:bg-[#9D74F8] transition-colors whitespace-nowrap"
                      >
                        Open Preview
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <section className="bg-surface rounded-2xl border border-line p-6 sm:p-8 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-6">
              <div className="flex items-center gap-4 pb-6 border-b border-line">
                <div className="w-16 h-16 rounded-2xl bg-kl-violet text-white flex items-center justify-center shrink-0">
                  <User className="w-8 h-8" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-2xl font-bold text-ink">
                    {profile.name}
                  </h2>
                  <p className="text-sm text-subtle">
                    @{profile.username} · Ages {profile.ageGroup} · Member since {profile.memberSince}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-name" className="text-sm font-semibold text-ink">
                    Display Name
                  </Label>
                  <Input
                    id="profile-name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="h-11 rounded-xl border-line-strong"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-email" className="text-sm font-semibold text-ink">
                    Account Email
                  </Label>
                  <Input
                    id="profile-email"
                    value={profile.email}
                    disabled
                    className="h-11 rounded-xl bg-soft border-line-strong text-subtle"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-grade" className="text-sm font-semibold text-ink">
                      Grade Level
                    </Label>
                    <Input
                      id="profile-grade"
                      value={formGrade}
                      onChange={(e) => setFormGrade(e.target.value)}
                      className="h-11 rounded-xl border-line-strong"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-subject" className="text-sm font-semibold text-ink">
                      Favorite Subject
                    </Label>
                    <Input
                      id="profile-subject"
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      className="h-11 rounded-xl border-line-strong"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <Button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-kl-violet hover:bg-[#9D74F8] text-white font-semibold gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>Save Preferences</span>
                  </Button>
                  {savedNotice && (
                    <span className="text-xs font-semibold text-success">
                      Preferences saved locally!
                    </span>
                  )}
                </div>
              </form>

              <div className="pt-6 border-t border-line">
                <p className="text-xs text-subtle">
                  Platform architecture supports {games.length} games and future educator &amp; developer portal extensions.
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
