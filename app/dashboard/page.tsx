"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, Gamepad2, Heart, Save, User } from 'lucide-react';
import { GAMES, getGameBySlug } from '@/data/games';
import { usePortal } from '@/components/portal/PortalProvider';
import { UserSidebar, type DashboardTab } from '@/components/portal/UserSidebar';
import { GameGrid } from '@/components/portal/GameGrid';
import { GameThumbnail } from '@/components/portal/GameThumbnail';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Game } from '@/types/portal';

export default function DashboardPage() {
  const { favorites, recentPlays, profile, updateProfile } = usePortal();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [savedNotice, setSavedNotice] = useState(false);

  const [formName, setFormName] = useState(profile.name);
  const [formGrade, setFormGrade] = useState(profile.gradeLevel);
  const [formSubject, setFormSubject] = useState(profile.favoriteSubject);

  const favoriteGames = useMemo(
    () =>
      favorites
        .map((slug) => getGameBySlug(slug))
        .filter((g): g is Game => Boolean(g)),
    [favorites]
  );

  const recentGameEntries = useMemo(
    () =>
      recentPlays
        .map((record) => {
          const game = getGameBySlug(record.gameSlug);
          return game ? { ...record, game } : null;
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [recentPlays]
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
          <p className="text-xs font-semibold text-[#3563E9]">Learner Portal</p>
          <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-[#172554]">
            Welcome, {profile.name}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Track your favorite educational games, recent activity, and learning preferences.
          </p>
        </div>
        <Link
          href="/games"
          className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#3563E9] text-white text-sm font-semibold hover:bg-[#2851CC] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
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
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#3563E9]/10 text-[#3563E9] flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Total Played Games</p>
                    <p className="font-heading text-2xl font-bold text-[#172554] tabular-nums">
                      {profile.totalPlayedCount}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Favorite Games</p>
                    <p className="font-heading text-2xl font-bold text-[#172554] tabular-nums">
                      {favoriteGames.length}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#48C78E]/15 text-[#15803D] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Recently Played</p>
                    <p className="font-heading text-2xl font-bold text-[#172554] tabular-nums">
                      {recentGameEntries.length}
                    </p>
                  </div>
                </div>
              </div>

              {/* Overview Quick Favorites */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-[#172554]">
                    Saved Favorites
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('favorites')}
                    className="text-sm font-semibold text-[#3563E9] hover:underline cursor-pointer"
                  >
                    Manage Favorites
                  </button>
                </div>

                {favoriteGames.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 text-center">
                    <p className="text-sm text-[#64748B]">
                      You haven&apos;t favorited any games yet. Tap the heart icon on any game card to save it here!
                    </p>
                  </div>
                ) : (
                  <GameGrid games={favoriteGames.slice(0, 3)} columns={3} />
                )}
              </section>

              {/* Overview Recent List */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-[#172554]">
                    Recently Played
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('recent')}
                    className="text-sm font-semibold text-[#3563E9] hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>

                <div className="divide-y divide-[#F1F5F9]">
                  {recentGameEntries.slice(0, 4).map(({ game, playedAtLabel, sessionMinutes }) => (
                    <div
                      key={game.id}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-20 aspect-video rounded-lg overflow-hidden shrink-0 border border-[#E2E8F0]">
                          <GameThumbnail game={game} />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/games/${game.slug}`}
                            className="font-heading text-sm sm:text-base font-bold text-[#172554] hover:text-[#3563E9] transition-colors truncate block"
                          >
                            {game.title}
                          </Link>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            {game.categoryName} · {playedAtLabel} · {sessionMinutes} min
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/games/${game.slug}`}
                        className="px-3.5 py-1.5 rounded-lg bg-[#F5F8FF] text-xs font-semibold text-[#3563E9] hover:bg-[#E8F1FF] transition-colors whitespace-nowrap shrink-0"
                      >
                        View Game
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* Favorites Tab */}
          {activeTab === 'favorites' && (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-[#172554]">
                    My Favorites
                  </h2>
                  <p className="text-sm text-[#64748B] mt-0.5">
                    Click the heart icon on any game to add or remove it from your list.
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-[#3563E9]">
                  {favoriteGames.length} saved
                </span>
              </div>

              {favoriteGames.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center space-y-4">
                  <Heart className="w-10 h-10 text-[#64748B]/60 mx-auto" aria-hidden="true" />
                  <h3 className="font-heading text-lg font-bold text-[#172554]">
                    No favorite games saved yet
                  </h3>
                  <p className="text-sm text-[#64748B] max-w-md mx-auto">
                    Browse the catalog and tap the heart icon on games you want to revisit anytime.
                  </p>
                  <Link
                    href="/games"
                    className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#3563E9] text-white text-sm font-semibold"
                  >
                    Browse All Games
                  </Link>
                </div>
              ) : (
                <GameGrid games={favoriteGames} columns={3} />
              )}
            </section>
          )}

          {/* Recently Played Tab */}
          {activeTab === 'recent' && (
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-5">
              <div>
                <h2 className="font-heading text-2xl font-bold text-[#172554]">
                  Recently Played
                </h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Games you recently previewed or explored on BrightPlay.
                </p>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                {recentGameEntries.map(({ game, playedAtLabel, sessionMinutes }) => (
                  <div
                    key={game.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-24 aspect-video rounded-xl overflow-hidden shrink-0 border border-[#E2E8F0]">
                        <GameThumbnail game={game} />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/games/${game.slug}`}
                          className="font-heading text-base font-bold text-[#172554] hover:text-[#3563E9] transition-colors truncate block"
                        >
                          {game.title}
                        </Link>
                        <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                          {game.categoryName} · Ages {game.ageRange} · {playedAtLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-[#64748B]">
                        {sessionMinutes} min session
                      </span>
                      <Link
                        href={`/games/${game.slug}`}
                        className="px-4 py-2 rounded-xl bg-[#3563E9] text-white text-xs font-semibold hover:bg-[#2851CC] transition-colors whitespace-nowrap"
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
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-6">
              <div className="flex items-center gap-4 pb-6 border-b border-[#E2E8F0]">
                <div className="w-16 h-16 rounded-2xl bg-[#3563E9] text-white flex items-center justify-center shrink-0">
                  <User className="w-8 h-8" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-2xl font-bold text-[#172554]">
                    {profile.name}
                  </h2>
                  <p className="text-sm text-[#64748B]">
                    @{profile.username} · Ages {profile.ageGroup} · Member since {profile.memberSince}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-name" className="text-sm font-semibold text-[#172554]">
                    Display Name
                  </Label>
                  <Input
                    id="profile-name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="h-11 rounded-xl border-[#DCE5F2]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="profile-email" className="text-sm font-semibold text-[#172554]">
                    Account Email
                  </Label>
                  <Input
                    id="profile-email"
                    value={profile.email}
                    disabled
                    className="h-11 rounded-xl bg-[#F5F8FF] border-[#DCE5F2] text-[#64748B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-grade" className="text-sm font-semibold text-[#172554]">
                      Grade Level
                    </Label>
                    <Input
                      id="profile-grade"
                      value={formGrade}
                      onChange={(e) => setFormGrade(e.target.value)}
                      className="h-11 rounded-xl border-[#DCE5F2]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-subject" className="text-sm font-semibold text-[#172554]">
                      Favorite Subject
                    </Label>
                    <Input
                      id="profile-subject"
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      className="h-11 rounded-xl border-[#DCE5F2]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <Button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-[#3563E9] hover:bg-[#2851CC] text-white font-semibold gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>Save Preferences</span>
                  </Button>
                  {savedNotice && (
                    <span className="text-xs font-semibold text-[#15803D]">
                      Preferences saved locally!
                    </span>
                  )}
                </div>
              </form>

              <div className="pt-6 border-t border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">
                  Platform architecture supports {GAMES.length} curated games and future educator &amp; developer portal extensions.
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
