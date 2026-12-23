"use client";

import { useEffect } from "react";
import { presenceService } from "@/services/presence";

/** How often an open, visible tab tells the server the visitor is still here. */
const PING_EVERY_MS = 30 * 1000;

/** Counts this visitor as live on the admin dashboard while the site is on screen. */
export function PresencePing() {
  useEffect(() => {
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      // Losing a ping only makes the count a little low: never bother the visitor
      presenceService.ping().catch(() => undefined);
    };
    ping();
    const timer = window.setInterval(ping, PING_EVERY_MS);
    document.addEventListener("visibilitychange", ping);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);

  return null;
}
