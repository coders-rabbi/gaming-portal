"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';

const AD_WIDTH = 300;
const AD_HEIGHT = 250;
const SIDEBAR_GAP = 24;
const MAX_SIDEBAR_ADS = 10;

/** False on the server, so extra ads are only ever added once the screen size is known. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** A 300×250 unit that shrinks only when its column is narrower than the ad. */
function FitAd() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / AD_WIDTH));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative w-full overflow-hidden" style={{ height: AD_HEIGHT * scale }}>
      <div
        className="absolute left-1/2 top-0 origin-top"
        style={{ width: AD_WIDTH, marginLeft: -AD_WIDTH / 2, transform: `scale(${scale})` }}
      >
        <AdvertisementPlaceholder variant="listing" />
      </div>
    </div>
  );
}

/** An ad that sits in a game grid and looks like one of its cards. */
export function AdCard() {
  return (
    <aside
      aria-label="Advertisement"
      className="col-span-full md:col-span-1 h-full flex flex-col justify-center overflow-hidden rounded-xl bg-[#121F4A] ring-1 ring-white/10"
    >
      <p className="py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A7B4D6]">
        Advertisement
      </p>
      <FitAd />
    </aside>
  );
}

/** Stacks as many ads as the sidebar has room for; a single one when it is not beside the content. */
export function SidebarAds({ className = '' }: { className?: string }) {
  const beside = useMediaQuery('(min-width: 1280px)');
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(1);

  useEffect(() => {
    const element = ref.current;
    if (!element || !beside) return;
    const observer = new ResizeObserver(([entry]) => {
      const fits = Math.floor((entry.contentRect.height + SIDEBAR_GAP) / (AD_HEIGHT + SIDEBAR_GAP));
      setCount(Math.max(1, Math.min(fits, MAX_SIDEBAR_ADS)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [beside]);

  return (
    <div className={`relative flex-1 xl:min-h-[250px] ${className}`}>
      {/* Out of flow beside the content, so the ads never make the page taller */}
      <div ref={ref} className="flex flex-col gap-6 xl:absolute xl:inset-0 xl:overflow-hidden">
        {Array.from({ length: beside ? count : 1 }, (_, index) => (
          <div key={index} className="shrink-0">
            <FitAd />
          </div>
        ))}
      </div>
    </div>
  );
}
