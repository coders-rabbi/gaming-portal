"use client";

import { useEffect, useRef, useState } from "react";
import AdBanner from "@/components/ads/AdBanner";

/** Adsterra 300×250 key (the same unit as SimpleAd). */
const SMALL_KEY = "1fb418e93ac48e300b445576a834a32b";

/**
 * A 728×90 banner where it fits, otherwise a 300×250 one. It goes by the width
 * of its own slot (sidebars make that narrower than the screen) and loads only
 * one of the two.
 */
export function ResponsiveBanner({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [wide, setWide] = useState<boolean | null>(null);

  useEffect(() => {
    const slot = ref.current;
    if (!slot) return;
    const observer = new ResizeObserver(([entry]) =>
      setWide(entry.contentRect.width >= 728),
    );
    observer.observe(slot);
    return () => observer.disconnect();
  }, []);

  return (
    <aside ref={ref} aria-label="Advertisement" className={`min-w-0 ${className}`}>
      <p className="pb-1.5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-subtle/70">
        Advertisement
      </p>
      {wide === true && <AdBanner />}
      {wide === false && <AdBanner adKey={SMALL_KEY} width={300} height={250} />}
    </aside>
  );
}
