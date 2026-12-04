"use client";

import React, { useEffect, useState } from "react";

interface GameLoadingBarProps {
  title: string;
  isLoaded: boolean;
}

/**
 * অন্য ডোমেইনের iframe থেকে আসল ডাউনলোড পার্সেন্ট পাওয়া যায় না, তাই এটা আনুমানিক:
 * লোড চলাকালীন ধীরে ধীরে ৯৫% পর্যন্ত যায়, গেম লোড হলে দ্রুত ১০০% হয়ে সরে যায়।
 */
export function GameLoadingBar({ title, isLoaded }: GameLoadingBarProps) {
  const [progress, setProgress] = useState(1);
  const [isHidden, setIsHidden] = useState(false);
  const isComplete = progress >= 100;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((p) =>
        isLoaded ? Math.min(100, p + 5) : p + Math.max(0, 95 - p) * 0.03,
      );
    }, 50);
    return () => window.clearInterval(timer);
  }, [isLoaded]);

  // ১০০% দেখানোর জন্য একটু অপেক্ষা করে সরানো হয়
  useEffect(() => {
    if (!isComplete) return;
    const timer = window.setTimeout(() => setIsHidden(true), 300);
    return () => window.clearTimeout(timer);
  }, [isComplete]);

  if (isHidden) return null;

  const percent = Math.floor(progress);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0e131b] px-6 text-white">
      <span className="text-sm font-semibold">Loading {title}…</span>
      <div
        role="progressbar"
        aria-label={`Loading ${title}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-3 w-full max-w-xs overflow-hidden rounded-full bg-white/15"
      >
        <div
          className="h-full rounded-full bg-[#FFD54F] transition-[width] duration-75 ease-linear"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="font-heading text-lg font-bold tabular-nums text-[#FFD54F]">
        {percent}%
      </span>
    </div>
  );
}
