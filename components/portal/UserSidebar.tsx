"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Heart, LayoutDashboard, LogOut, Trophy, User, Wallet } from 'lucide-react';
import { usePortal } from '@/components/portal/PortalProvider';

export type DashboardTab = 'overview' | 'scores' | 'favorites' | 'recent' | 'topup' | 'profile';

interface UserSidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  favoritesCount: number;
  recentCount: number;
}

const SIDEBAR_ITEMS: {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'scores', label: 'My Scores', icon: Trophy },
  { id: 'favorites', label: 'My Favorites', icon: Heart },
  { id: 'recent', label: 'Recently Played', icon: Clock },
  { id: 'topup', label: 'Top Up', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: User },
];

export function UserSidebar({
  activeTab,
  onSelectTab,
  favoritesCount,
  recentCount,
}: UserSidebarProps) {
  const router = useRouter();
  const { isLoggedIn, logOut } = usePortal();

  const handleLogOut = async () => {
    await logOut();
    router.replace('/learner-login');
  };

  return (
    <aside className="bg-surface rounded-xl border border-line p-3 shadow-[0_2px_10px_rgba(23,37,84,0.03)]">
      <nav aria-label="Dashboard navigation" className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto">
        {SIDEBAR_ITEMS.filter((item) => item.id !== 'topup' || isLoggedIn).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const count =
            item.id === 'favorites'
              ? favoritesCount
              : item.id === 'recent'
                ? recentCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-kl-violet text-white'
                  : 'text-ink hover:bg-soft'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-white/80' : 'text-subtle'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
        {isLoggedIn && (
          <button
            type="button"
            onClick={handleLogOut}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-danger hover:bg-[#E11D48]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        )}
      </nav>
    </aside>
  );
}
