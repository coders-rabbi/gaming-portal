"use client";

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { THEME_STORAGE_KEY } from '@/lib/theme';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Dark is the default, so only light mode marks the <html> element. */
const isLight = () => document.documentElement.dataset.theme === 'light';

function setLight(light: boolean) {
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, light ? 'light' : 'dark');
  } catch {
    // The choice just won't be remembered
  }
  listeners.forEach((listener) => listener());
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  const label = light ? 'Switch to dark mode' : 'Switch to light mode';
  const Icon = light ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={() => setLight(!light)}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-white/10 text-[#FFD54F] hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F] ${className}`}
    >
      <Icon className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
