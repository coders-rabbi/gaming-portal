"use client";

import React from 'react';
import { Clock, Heart, LayoutDashboard, User } from 'lucide-react';

export type DashboardTab = 'overview' | 'favorites' | 'recent' | 'profile';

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
  { id: 'favorites', label: 'My Favorites', icon: Heart },
  { id: 'recent', label: 'Recently Played', icon: Clock },
  { id: 'profile', label: 'Profile', icon: User },
];

export function UserSidebar({
  activeTab,
  onSelectTab,
  favoritesCount,
  recentCount,
}: UserSidebarProps) {
  return (
    <aside className="bg-white rounded-xl border border-[#E2E8F0] p-3 shadow-[0_2px_10px_rgba(23,37,84,0.03)]">
      <nav aria-label="Dashboard navigation" className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto">
        {SIDEBAR_ITEMS.map((item) => {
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
                  ? 'bg-[#3563E9] text-white'
                  : 'text-[#172554] hover:bg-[#F5F8FF]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-white/90' : 'text-[#64748B]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
