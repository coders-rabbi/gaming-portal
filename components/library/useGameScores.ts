"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { gameScoresService, type GameScoreRecord } from "@/services/game-scores";

/** A short message shown over the game after it reports a score. */
export type ScoreNotice =
  | { kind: "best"; score: number }
  | { kind: "saved"; score: number }
  | { kind: "login" };

const NOTICE_MS = 3500;
/** Just over the server's 2 s gap between two saves of the same game. */
const RETRY_MS = 2100;
/** The "log in to save" hint shows at most once per browser tab. */
const LOGIN_HINT_KEY = "kiduland_score_login_hint_v1";

interface ScoreMessage {
  source: "kiduland-game";
  type: "ready" | "score";
  score?: number;
  level?: number;
}

function isScoreMessage(d: unknown): d is ScoreMessage {
  return !!d && typeof d === "object" && (d as ScoreMessage).source === "kiduland-game";
}

/**
 * Listens to the game iframe (public/games/_shared/kiduland-score.js): saves
 * each reported score to the learner's account and sends their best back to
 * the game. A guest gets a one-time "log in to save" hint instead.
 */
export function useGameScores(
  gameKey: string,
  iframeRef: RefObject<HTMLIFrameElement | null>,
  isLoggedIn: boolean,
) {
  const [myBest, setMyBest] = useState<GameScoreRecord | null>(null);
  const [notice, setNotice] = useState<ScoreNotice | null>(null);
  const bestRef = useRef<GameScoreRecord | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((n: ScoreNotice) => {
    setNotice(n);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), NOTICE_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const remember = useCallback((rec: GameScoreRecord | null) => {
    bestRef.current = rec;
    setMyBest(rec);
  }, []);

  const sendBestToGame = useCallback(() => {
    const rec = bestRef.current;
    const win = iframeRef.current?.contentWindow;
    if (!rec || !win) return;
    win.postMessage(
      {
        source: "kiduland-site",
        type: "best",
        best: { bestScore: rec.bestScore, bestLevel: rec.bestLevel, plays: rec.plays },
      },
      window.location.origin,
    );
  }, [iframeRef]);

  // The learner's saved best for this game
  useEffect(() => {
    if (!isLoggedIn) {
      remember(null);
      return;
    }
    let alive = true;
    gameScoresService
      .forGame(gameKey)
      .then((rec) => {
        if (!alive) return;
        remember(rec);
        sendBestToGame();
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [gameKey, isLoggedIn, remember, sendBestToGame]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      // Only this page's own game frame may report scores
      if (e.origin !== window.location.origin) return;
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      if (!isScoreMessage(e.data)) return;

      if (e.data.type === "ready") {
        sendBestToGame();
        return;
      }
      const { score, level } = e.data;
      if (typeof score !== "number" || !Number.isFinite(score) || score < 0) return;

      if (!isLoggedIn) {
        if (!window.sessionStorage.getItem(LOGIN_HINT_KEY)) {
          window.sessionStorage.setItem(LOGIN_HINT_KEY, "1");
          show({ kind: "login" });
        }
        return;
      }

      const lv = typeof level === "number" && level >= 0 ? Math.floor(level) : undefined;
      const submit = (retry: boolean) =>
        gameScoresService
          .submit(gameKey, Math.floor(score), lv)
          .then((res) => {
            if (res.saved && res.score) {
              remember(res.score);
              sendBestToGame();
              show({ kind: res.isNewBest ? "best" : "saved", score: Math.floor(score) });
            } else if (retry) {
              // The server takes one score per game every 2 s; a quick
              // restart can end the next round sooner, so send it again.
              retries.add(window.setTimeout(() => submit(false), RETRY_MS));
            }
          })
          .catch(() => undefined);
      submit(true);
    };
    const retries = new Set<number>();
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      retries.forEach((t) => window.clearTimeout(t));
    };
  }, [gameKey, iframeRef, isLoggedIn, remember, sendBestToGame, show]);

  return { myBest, notice };
}
