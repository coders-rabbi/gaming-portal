"use client";

import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useSyncExternalStore,
} from 'react';
import { MotionConfig } from 'motion/react';
import {
  DEFAULT_FAVORITE_SLUGS,
  DEFAULT_RECENT_PLAYS,
  DEFAULT_USER_PROFILE,
  DEMO_WALLET,
} from '@/data/educational';
import { clearSession, hasLiveSession, onSessionExpired, SESSION_STORAGE_KEY } from '@/lib/auth/session';
import { learnerLoginService } from '@/services/learner-login';
import type { LearnerUser } from '@/types/auth';
import type { RecentPlayRecord, UserProfile, Wallet, WalletTransaction } from '@/types/portal';

interface PortalStoreState {
  favorites: string[];
  recentPlays: RecentPlayRecord[];
  profile: UserProfile;
  isLoggedIn: boolean;
  wallet: Wallet;
}

interface PortalContextValue extends PortalStoreState {
  isFavorite: (slug: string) => boolean;
  toggleFavorite: (slug: string) => void;
  recordGamePreview: (slug: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  /** Call after a successful learner login (the tokens must already be saved). */
  logIn: (user: LearnerUser) => void;
  logOut: () => Promise<void>;
  earnTokens: (tokens: number, label: string) => void;
  /** Returns false when the token balance is too low. */
  buyCoins: (tokenCost: number, coins: number) => boolean;
  hydrated: boolean;
}

const PortalContext = createContext<PortalContextValue | null>(null);

const FAVORITES_STORAGE_KEY = 'brightplay_favorites_v1';
const RECENT_STORAGE_KEY = 'brightplay_recent_v1';
const PROFILE_STORAGE_KEY = 'brightplay_profile_v1';

const WALLET_STORAGE_KEY = 'brightplay_wallet_v1';

const DEFAULT_WALLET: Wallet = { ...DEMO_WALLET, history: [] };

function withTransaction(wallet: Wallet, entry: Omit<WalletTransaction, 'id' | 'at'>): Wallet {
  const transaction: WalletTransaction = {
    ...entry,
    id: `${Date.now()}-${wallet.history.length}`,
    at: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
  };
  return {
    tokens: wallet.tokens + entry.tokens,
    coins: wallet.coins + entry.coins,
    history: [transaction, ...wallet.history].slice(0, 10),
  };
}

const SERVER_SNAPSHOT: PortalStoreState = {
  favorites: DEFAULT_FAVORITE_SLUGS,
  recentPlays: DEFAULT_RECENT_PLAYS,
  profile: DEFAULT_USER_PROFILE,
  isLoggedIn: false,
  wallet: DEFAULT_WALLET,
};

let clientSnapshotCache: PortalStoreState | null = null;
const listeners = new Set<() => void>();

function readFromStorage(): PortalStoreState {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  if (clientSnapshotCache) return clientSnapshotCache;

  let favorites = DEFAULT_FAVORITE_SLUGS;
  let recentPlays = DEFAULT_RECENT_PLAYS;
  let profile = DEFAULT_USER_PROFILE;
  let wallet = DEFAULT_WALLET;

  try {
    const rawFavs = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (rawFavs) {
      const parsed = JSON.parse(rawFavs);
      if (Array.isArray(parsed)) favorites = parsed;
    }
    const rawRecent = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (rawRecent) {
      const parsed = JSON.parse(rawRecent);
      if (Array.isArray(parsed)) recentPlays = parsed;
    }
    const rawProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed && typeof parsed === 'object') {
        profile = { ...DEFAULT_USER_PROFILE, ...parsed };
      }
    }
    const rawWallet = window.localStorage.getItem(WALLET_STORAGE_KEY);
    if (rawWallet) {
      const parsed = JSON.parse(rawWallet);
      if (Number.isFinite(parsed?.coins) && Number.isFinite(parsed?.tokens) && Array.isArray(parsed?.history)) {
        wallet = parsed;
      }
    }
  } catch {
    // Ignore localStorage read errors
  }

  // Logged in means a real session exists, not a stored flag
  const isLoggedIn = hasLiveSession();

  clientSnapshotCache = { favorites, recentPlays, profile, isLoggedIn, wallet };
  return clientSnapshotCache;
}

function updateStore(updater: (prev: PortalStoreState) => PortalStoreState) {
  const prev = readFromStorage();
  const next = updater(prev);
  clientSnapshotCache = next;

  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next.favorites));
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next.recentPlays));
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next.profile));
    window.localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(next.wallet));
  } catch {
    // Ignore localStorage write errors
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab logged in or out: read everything again
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SESSION_STORAGE_KEY) return;
    clientSnapshotCache = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function forgetLearner() {
  clearSession();
  updateStore((prev) => ({ ...prev, isLoggedIn: false, profile: DEFAULT_USER_PROFILE }));
}

function getClientSnapshot() {
  return readFromStorage();
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

const subscribeNoop = () => () => {};

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const toggleFavorite = useCallback((slug: string) => {
    updateStore((prev) => {
      const exists = prev.favorites.includes(slug);
      const favorites = exists
        ? prev.favorites.filter((item) => item !== slug)
        : [slug, ...prev.favorites];
      return { ...prev, favorites };
    });
  }, []);

  const isFavorite = useCallback(
    (slug: string) => state.favorites.includes(slug),
    [state.favorites]
  );

  const recordGamePreview = useCallback((slug: string) => {
    updateStore((prev) => {
      const existingTop = prev.recentPlays[0];
      if (existingTop?.gameSlug === slug && existingTop.playedAtLabel === 'Just viewed') {
        return prev;
      }
      const filtered = prev.recentPlays.filter((item) => item.gameSlug !== slug);
      const recentPlays: RecentPlayRecord[] = [
        { gameSlug: slug, playedAtLabel: 'Just viewed', sessionMinutes: 10 },
        ...filtered,
      ].slice(0, 8);
      return { ...prev, recentPlays };
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    updateStore((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const logIn = useCallback((user: LearnerUser) => {
    updateStore((prev) => ({
      ...prev,
      isLoggedIn: true,
      profile: {
        ...prev.profile,
        name: user.learnerName,
        email: user.email,
        username: user.email.split('@')[0],
      },
    }));
  }, []);

  const logOut = useCallback(async () => {
    try {
      await learnerLoginService.logout();
    } catch {
      // Server unreachable or session already gone: still log out here
    }
    forgetLearner();
  }, []);

  useEffect(() => onSessionExpired(forgetLearner), []);

  const earnTokens = useCallback((tokens: number, label: string) => {
    updateStore((prev) => ({ ...prev, wallet: withTransaction(prev.wallet, { label, tokens, coins: 0 }) }));
  }, []);

  const buyCoins = useCallback((tokenCost: number, coins: number) => {
    if (readFromStorage().wallet.tokens < tokenCost) return false;
    updateStore((prev) => ({
      ...prev,
      wallet: withTransaction(prev.wallet, { label: 'Bought coins', tokens: -tokenCost, coins }),
    }));
    return true;
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <PortalContext.Provider
        value={{
          favorites: state.favorites,
          isFavorite,
          toggleFavorite,
          recentPlays: state.recentPlays,
          recordGamePreview,
          profile: state.profile,
          updateProfile,
          isLoggedIn: state.isLoggedIn,
          logIn,
          logOut,
          wallet: state.wallet,
          earnTokens,
          buyCoins,
          hydrated,
        }}
      >
        {children}
      </PortalContext.Provider>
    </MotionConfig>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used within a PortalProvider');
  }
  return ctx;
}
