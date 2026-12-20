"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Adsterra Native Banner — নতুন কোড পেলে শুধু এই key বদলালেই হবে
const NATIVE_KEY = "c210f00b5e0462adec9b6b5eefbb22ef";

const srcDoc = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <base target="_blank">
    <style>body{margin:0;overflow:hidden;font-family:sans-serif}</style>
  </head>
  <body>
    <script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/${NATIVE_KEY}"></script>
    <div id="container-${NATIVE_KEY}"></div>
  </body>
</html>`;

const subscribeNoop = () => () => {};

export function NativeAd({
  className = "",
  onFilled,
}: {
  className?: string;
  /** Called when an ad is actually on screen. */
  onFilled?: () => void;
}) {
  // Only in the browser, so the frame's load event is never missed
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    const body = frame?.contentDocument?.body;
    const view = frame?.contentWindow as
      | (Window & typeof globalThis)
      | null
      | undefined;
    if (!loaded || !body || !view) return;
    const measure = () =>
      setHeight(Math.ceil(body.getBoundingClientRect().height));
    const observer = new view.ResizeObserver(measure);
    observer.observe(body);
    measure();
    return () => observer.disconnect();
  }, [loaded]);

  const filled = height > 20;

  useEffect(() => {
    if (filled) onFilled?.();
  }, [filled, onFilled]);

  if (!mounted) return null;

  return (
    <aside
      aria-label="Advertisement"
      aria-hidden={!filled}
      className={
        filled
          ? `overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/5 p-2 ${className}`
          : "h-0 overflow-hidden !m-0"
      }
    >
      {filled && (
        <p className="pb-1.5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-subtle/70">
          Advertisement
        </p>
      )}
      <iframe
        ref={frameRef}
        srcDoc={srcDoc}
        onLoad={() => setLoaded(true)}
        title="Advertisement"
        scrolling="no"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        // white behind the ad: its own text is dark, unreadable on the dark theme
        className="block w-full rounded-xl border-0 bg-white"
        style={{ height: Math.max(height, 1) }}
      />
    </aside>
  );
}
