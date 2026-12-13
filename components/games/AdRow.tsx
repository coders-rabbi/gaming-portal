"use client";

import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { useMediaQuery } from '@/components/portal/AdSlots';
import { useSyncExternalStore } from 'react';

const subscribeNoop = () => () => {};

/**
 * A clearly labelled ad strip that sits between game collections: the 728×90
 * banner on wide screens, the 300×250 unit on phones. Rendered only in the
 * browser so one ad request is made for the right size.
 */
export function AdRow({ className = '' }: { className?: string }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  // The banner is 728px wide; below this width the content column is narrower than that.
  const wide = useMediaQuery('(min-width: 1100px)');

  return (
    <aside
      aria-label="Advertisement"
      className={`overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/5 py-2 ${className}`}
    >
      <p className="pb-1.5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-subtle/70">
        Advertisement
      </p>
      <div className={wide ? 'min-h-[90px]' : 'min-h-[250px]'}>
        {mounted && <AdvertisementPlaceholder variant={wide ? 'banner' : 'listing'} />}
      </div>
    </aside>
  );
}
