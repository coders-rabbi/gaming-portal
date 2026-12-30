"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Gamepad2,
  Heart,
  ListChecks,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { LibraryThumbnail } from "@/components/library/LibraryThumbnail";
import { GameLoadingBar } from "@/components/portal/GameLoadingBar";
import { usePortal } from "@/components/portal/PortalProvider";
import { GameShelf } from "@/components/games/GameShelf";
import { NativeAd } from "@/components/ads/NativeAd";
import { gameStatsService } from "@/services/game-stats";
import { useGameScores } from "@/components/library/useGameScores";
import { GENRE_ICONS } from "@/components/games/icons";
import { gameSkills, genreHref, getGenre } from "@/lib/collections";
import type { Genre } from "@/data/collections";
import {
  gameKey,
  libraryCategoryHref,
  libraryGameHref,
  type LibraryGame,
} from "@/types/gameLibrary";
import { SimpleAd } from "../ads/SimpleAd";
import AdBanner from "../ads/AdBanner";

interface LibraryGamePlayerProps {
  game: LibraryGame;
  moreGames: LibraryGame[];
}

const BTN =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky";
const BTN_GHOST = `${BTN} bg-white/[0.06] text-ink ring-1 ring-white/10 hover:bg-white/[0.12]`;

/* Fullscreen API with the webkit names older Safari / iPad still use. iPhone has none at all. */
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type FsDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
function fullscreenElement(): Element | null {
  const doc = document as FsDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}
async function requestFs(el: HTMLElement): Promise<boolean> {
  const fsEl = el as FsElement;
  const request = fsEl.requestFullscreen ?? fsEl.webkitRequestFullscreen;
  if (!request) return false;
  try {
    // Some phone browsers (in-app webviews, the desktop app's pane) never settle
    // the promise: give up after a moment and use the in-page fallback instead
    await Promise.race([
      Promise.resolve(request.call(fsEl)),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1500)),
    ]);
    return fullscreenElement() === el;
  } catch {
    return fullscreenElement() === el;
  }
}
async function exitFs(): Promise<void> {
  const doc = document as FsDocument;
  try {
    if (doc.exitFullscreen) await doc.exitFullscreen();
    else await doc.webkitExitFullscreen?.();
  } catch {
    // Already out of fullscreen
  }
}
type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> };

/** Facts we actually know about a game, shown as "Game Features". */
function gameFeatures(game: LibraryGame): string[] {
  const tags = new Set(game.tags.map((t) => t.toLowerCase()));
  const features = ["Free to play", "No download needed", "Fullscreen mode"];
  if (tags.has("levels")) features.push("Level-based challenges");
  if (tags.has("quiz")) features.push("Quiz questions");
  if (tags.has("bangla")) features.push("Bangla language");
  if (game.orientation === "portrait")
    features.push("Made for phones (portrait)");
  if (game.orientation === "landscape") features.push("Best in landscape");
  return features;
}

/**
 * Game page: the player is the hero. Artwork + a big Play Now button until the
 * visitor starts, then the game iframe (unchanged embedding) with restart,
 * fullscreen and share controls. Details and related games follow below.
 */
export function LibraryGamePlayer({ game, moreGames }: LibraryGamePlayerProps) {
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFrameLoaded, setIsFrameLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { isFavorite, toggleFavorite, recordGamePreview, isLoggedIn } = usePortal();
  const key = gameKey(game);
  const { myBest, notice } = useGameScores(key, iframeRef, isLoggedIn);
  const favorited = isFavorite(key);
  const genres = (game.genres ?? [])
    .map(getGenre)
    .filter((g): g is Genre => !!g);
  const skills = gameSkills(game);
  const features = gameFeatures(game);
  const sideGames = moreGames.slice(0, 6);

  useEffect(() => {
    recordGamePreview(key);
  }, [key, recordGamePreview]);

  // Count a play each time the game starts (Play Now or Restart). A lost
  // count never bothers the player; the server skips quick repeats.
  useEffect(() => {
    if (!isPlaying) return;
    gameStatsService.recordPlay(key).catch(() => undefined);
  }, [isPlaying, reloadKey, key]);

  useEffect(() => {
    const onChange = () => {
      const on = fullscreenElement() === stageRef.current;
      setIsFullscreen(on);
      // Real fullscreen arrived late: drop the in-page fallback
      if (on) setExpanded(false);
      if (!on) {
        try {
          screen.orientation?.unlock?.();
        } catch {
          // Not supported
        }
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  // Phones without the Fullscreen API (iPhone): the stage covers the whole
  // screen instead. Lock page scroll, and let Escape or the phone's Back
  // button leave it.
  const pushedHistory = useRef(false);
  useEffect(() => {
    if (!expanded) return;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    root.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.history.pushState({ klFullscreen: true }, "");
    pushedHistory.current = true;
    const onPop = () => {
      pushedHistory.current = false;
      setExpanded(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prevOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      // Left with our button: drop the history entry we added
      if (pushedHistory.current) {
        pushedHistory.current = false;
        window.history.back();
      }
    };
  }, [expanded]);

  const handleFrameLoad = useCallback(() => {
    setIsFrameLoaded(true);
    // Let keyboard controls reach the game straight away
    iframeRef.current?.focus();
  }, []);

  const restart = useCallback(() => {
    setIsFrameLoaded(false);
    setReloadKey((k) => k + 1);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    if (fullscreenElement()) {
      await exitFs();
      return;
    }
    if (expanded) {
      setExpanded(false);
      return;
    }
    if (!isPlaying) setIsPlaying(true);
    if (await requestFs(el)) {
      // Turn a phone to the side the game is made for (Android; ignored elsewhere)
      const orientation = screen.orientation as LockableOrientation | undefined;
      if (game.orientation && orientation?.lock) {
        orientation.lock(game.orientation).catch(() => {});
      }
    } else {
      setExpanded(true);
    }
    iframeRef.current?.focus();
  }, [expanded, isPlaying, game.orientation]);

  const shareGame = useCallback(async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: game.title,
          text: `Play ${game.title} free on KiduLand!`,
          url,
        });
        return;
      } catch (err) {
        // User closed the share sheet: nothing more to do
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Otherwise fall back to copying the link
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("textarea");
      input.value = url;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  }, [game.title]);

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  };

  const expandedNow = isFullscreen || expanded;

  const stageSize = isFullscreen
    ? "relative w-full h-full"
    : expanded
      ? // Covers the whole screen; dvh follows the phone's moving address bar
        game.orientation === "landscape"
        ? // ...and on a phone held upright a landscape game is turned on its side
          "fixed inset-0 z-[9999] h-[100dvh] w-screen pointer-coarse:portrait:inset-auto pointer-coarse:portrait:left-full pointer-coarse:portrait:top-0 pointer-coarse:portrait:h-[100vw] pointer-coarse:portrait:w-[100dvh] pointer-coarse:portrait:origin-top-left pointer-coarse:portrait:rotate-90"
        : "fixed inset-0 z-[9999] h-[100dvh] w-screen"
      : isPlaying && game.orientation !== "landscape"
        ? "relative w-full h-[76svh] min-h-[480px] max-h-[800px]"
        : "relative w-full aspect-[4/3] sm:aspect-video";

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-4">
      {/* Back + breadcrumb */}
      <div className="mb-3.5 flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className={`${BTN_GHOST} w-10 px-0 shrink-0`}
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-sm text-subtle min-w-0">
            <li className="hidden sm:block">
              <Link href="/" className="font-semibold hover:text-white">
                Home
              </Link>
            </li>
            <li className="hidden sm:block" aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              <Link
                href={libraryCategoryHref(game.categorySlug)}
                className="font-semibold hover:text-white"
              >
                {game.categoryName}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li className="truncate font-bold text-ink" aria-current="page">
              {game.title}
            </li>
          </ol>
        </nav>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {/* ---------------------------------------------------------- player */}
          <section
            aria-label={`${game.title} game`}
            className={`overflow-hidden rounded-3xl bg-surface ring-1 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] transition-shadow ${
              isPlaying ? "ring-kl-violet/40" : "ring-white/10"
            }`}
          >
            <div
              ref={stageRef}
              className={`overflow-hidden bg-[#070A17] ${stageSize}`}
            >
              {isPlaying ? (
                <>
                  <iframe
                    key={reloadKey}
                    ref={iframeRef}
                    src={game.playUrl}
                    title={game.title}
                    tabIndex={0}
                    onLoad={handleFrameLoad}
                    allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope"
                    allowFullScreen
                    // allow-downloads: the Save button in games (Coloring Book, Dress Up) needs it
                    sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads"
                    className="absolute inset-0 h-full w-full border-0 bg-[#0e131b]"
                  />
                  {notice && (
                    <div
                      role="status"
                      className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3"
                    >
                      {notice.kind === "login" ? (
                        <Link
                          href="/learner-login"
                          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#0B1024]/90 px-4 py-2 text-sm font-bold text-white shadow-lg ring-1 ring-kl-sky/50 backdrop-blur-sm hover:bg-[#0B1024]"
                        >
                          <Trophy className="h-4 w-4 text-kl-sky" aria-hidden="true" />
                          Log in to save your score
                        </Link>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold shadow-lg backdrop-blur-sm ${
                            notice.kind === "best"
                              ? "bg-kl-yellow text-[#3B2A00] ring-2 ring-white/50"
                              : "bg-[#0B1024]/90 text-white ring-1 ring-white/20"
                          }`}
                        >
                          <Trophy className="h-4 w-4" aria-hidden="true" />
                          {notice.kind === "best"
                            ? `New best! ${notice.score.toLocaleString("en-US")}`
                            : `Score saved: ${notice.score.toLocaleString("en-US")}`}
                        </span>
                      )}
                    </div>
                  )}
                  {expandedNow && (
                    // In fullscreen the controls bar below is hidden: this is the way out
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label="Exit fullscreen"
                      title="Exit fullscreen"
                      className="absolute z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/90 ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky left-[max(0.5rem,env(safe-area-inset-left))] top-[max(0.5rem,env(safe-area-inset-top))]"
                    >
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <GameLoadingBar
                    key={`${game.playUrl}-${reloadKey}`}
                    title={game.title}
                    isLoaded={isFrameLoaded}
                    backdrop={
                      <LibraryThumbnail
                        game={game}
                        priority
                        zoomOnHover={false}
                      />
                    }
                  />
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  aria-label={`Play ${game.title} now`}
                  className="group absolute inset-0 block w-full cursor-pointer text-left focus-visible:outline-none"
                >
                  {/* blurred artwork backdrop */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 scale-110 blur-2xl opacity-60"
                  >
                    <LibraryThumbnail
                      game={game}
                      priority
                      zoomOnHover={false}
                    />
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,10,23,0.25),rgba(7,10,23,0.85))]"
                  />
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 sm:gap-5 p-5">
                    <span className="relative hidden sm:block w-[min(46%,520px)] aspect-video overflow-hidden rounded-2xl ring-2 ring-white/20 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] transition-transform duration-500 group-hover:scale-[1.02]">
                      <LibraryThumbnail game={game} priority />
                    </span>
                    <span className="sm:hidden font-heading text-2xl font-bold text-white text-center drop-shadow-lg line-clamp-2">
                      {game.title}
                    </span>
                    <span className="kl-pulse inline-flex h-14 sm:h-16 items-center gap-3 rounded-full bg-gradient-to-r from-kl-violet to-[#7C4DEB] pl-2 pr-7 sm:pr-9 font-heading text-lg sm:text-2xl font-bold text-white shadow-[0_14px_40px_-10px_rgba(139,92,246,0.95)] ring-2 ring-white/25 transition-transform duration-200 group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-4 group-focus-visible:ring-kl-sky">
                      <span className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-white text-kl-violet">
                        <Play
                          className="h-5 w-5 sm:h-6 sm:w-6 translate-x-[2px] fill-current"
                          aria-hidden="true"
                        />
                      </span>
                      Play Now
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-white/70">
                      Free · No download · Instant play
                    </span>
                  </span>
                </button>
              )}
            </div>

            {/* Title + controls */}
            {/* Wraps by the card's own width (the sidebars make it narrow on wide screens too) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-[#182039] px-4 py-3.5 sm:px-5">
              <div className="min-w-0 grow basis-64">
                <h1 className="font-heading text-xl sm:text-2xl font-bold leading-tight text-white break-words">
                  {game.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {genres.slice(0, 3).map((genre) => {
                    const Icon = GENRE_ICONS[genre.icon];
                    return (
                      <Link
                        key={genre.slug}
                        href={genreHref(genre)}
                        className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-xs font-bold text-ink ring-1 ring-white/10 hover:bg-white/[0.12]"
                      >
                        <Icon
                          className="h-3 w-3"
                          style={{ color: genre.colors[0] }}
                          aria-hidden="true"
                        />
                        {genre.name}
                      </Link>
                    );
                  })}
                  {myBest && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-kl-yellow/15 px-2 py-0.5 text-xs font-extrabold text-kl-yellow ring-1 ring-kl-yellow/40"
                      title={`Played ${myBest.plays} ${myBest.plays === 1 ? "time" : "times"}`}
                    >
                      <Trophy className="h-3 w-3" aria-hidden="true" />
                      Your best: {myBest.bestScore.toLocaleString("en-US")}
                    </span>
                  )}
                  {genres.length === 0 && (
                    <Link
                      href={libraryCategoryHref(game.categorySlug)}
                      className="text-xs font-bold text-link hover:underline"
                    >
                      {game.categoryName}
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFavorite(key)}
                  aria-pressed={favorited}
                  title={
                    favorited ? "Remove from favorites" : "Add to favorites"
                  }
                  className={`${BTN} ${
                    favorited
                      ? "bg-kl-pink/15 text-kl-pink ring-1 ring-kl-pink/40 hover:bg-kl-pink/25"
                      : "bg-white/[0.06] text-ink ring-1 ring-white/10 hover:bg-white/[0.12]"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${favorited ? "fill-current" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {favorited ? "Favorited" : "Favorite"}
                  </span>
                </button>
                {isPlaying && (
                  <button
                    type="button"
                    onClick={restart}
                    title="Restart game"
                    className={BTN_GHOST}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Restart</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={shareGame}
                  title="Share this game"
                  className={BTN_GHOST}
                >
                  {linkCopied ? (
                    <Check className="h-4 w-4 text-kl-lime" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {linkCopied ? "Link copied" : "Share"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={
                    expandedNow ? "Exit fullscreen" : "Enter fullscreen"
                  }
                  title="Fullscreen"
                  className={`${BTN} bg-kl-violet text-white hover:bg-[#9D74F8]`}
                >
                  {expandedNow ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {expandedNow ? "Exit" : "Fullscreen"}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* ---------------------------------------------------------- details */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <InfoCard
              icon={<BookOpen className="h-[18px] w-[18px] text-kl-sky" />}
              title="About This Game"
            >
              <p className="text-[15px] leading-relaxed text-subtle">
                {game.description ??
                  `${game.title} is part of the ${game.categoryName} collection on KiduLand. Press Play Now to start, use Fullscreen for the best view, and Restart any time.`}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/[0.06]">
                  <dt className="text-xs font-semibold text-subtle">
                    Category
                  </dt>
                  <dd className="font-bold text-white">
                    <Link
                      href={libraryCategoryHref(game.categorySlug)}
                      className="hover:text-kl-sky"
                    >
                      {game.categoryName}
                    </Link>
                  </dd>
                </div>
                <div className="rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/[0.06]">
                  <dt className="text-xs font-semibold text-subtle">
                    Plays on
                  </dt>
                  <dd className="font-bold text-white">Web browser</dd>
                </div>
              </dl>
            </InfoCard>

            {game.howToPlay.length > 0 ? (
              <InfoCard
                icon={<ListChecks className="h-[18px] w-[18px] text-kl-lime" />}
                title="How to Play"
              >
                <ol className="space-y-2.5">
                  {game.howToPlay.map((step, index) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 text-[15px] leading-relaxed text-subtle"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-kl-lime/15 text-xs font-extrabold tabular-nums text-kl-lime">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </InfoCard>
            ) : (
              <InfoCard
                icon={<Gamepad2 className="h-[18px] w-[18px] text-kl-lime" />}
                title="How to Play"
              >
                <p className="text-[15px] leading-relaxed text-subtle">
                  Press <strong className="text-white">Play Now</strong>.
                  Instructions appear inside the game when it starts. Use{" "}
                  <strong className="text-white">Fullscreen</strong> for the
                  biggest view and{" "}
                  <strong className="text-white">Restart</strong> to begin
                  again.
                </p>
              </InfoCard>
            )}

            <InfoCard
              icon={<Sparkles className="h-[18px] w-[18px] text-kl-yellow" />}
              title="Game Features"
            >
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                {features.map((f) => (
                  <li
                    key={f}
                    className="flex items-center gap-2 text-sm font-semibold text-ink"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-kl-violet/20 text-[#C4B5FD]">
                      <Check
                        className="h-3 w-3"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </InfoCard>

            {skills.length > 0 && (
              <InfoCard
                icon={<Star className="h-[18px] w-[18px] text-kl-orange" />}
                title="Skills You Can Develop"
              >
                <ul className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <li
                      key={s}
                      className="rounded-full bg-gradient-to-r from-kl-orange/15 to-kl-yellow/10 px-3 py-1.5 text-sm font-bold text-[#FED7AA] ring-1 ring-kl-orange/25"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </InfoCard>
            )}
          </div>

          {game.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Tags">
              {game.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    href={`/search?q=${encodeURIComponent(tag)}`}
                    className="inline-block rounded-full bg-white/[0.04] px-3 py-1 text-xs font-bold text-subtle ring-1 ring-white/[0.08] hover:bg-white/[0.1] hover:text-white"
                  >
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <AdBanner />
        </div>

        {/* ------------------------------------------------------------ aside */}
        <aside className="flex flex-col gap-5 min-w-0">
          {sideGames.length > 0 && (
            <section
              aria-labelledby="up-next-heading"
              className="rounded-3xl bg-surface/70 p-3.5 ring-1 ring-white/[0.06]"
            >
              <h2
                id="up-next-heading"
                className="mb-2.5 px-1 font-heading text-lg font-bold text-white"
              >
                Play Next
              </h2>
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-1">
                {sideGames.map((g) => (
                  <li key={gameKey(g)}>
                    <Link
                      href={libraryGameHref(g)}
                      className="group flex flex-col gap-2 rounded-2xl p-1.5 transition-colors hover:bg-white/[0.05] xl:flex-row xl:items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky"
                    >
                      <span className="relative aspect-video w-full xl:w-[118px] shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10">
                        <LibraryThumbnail game={g} />
                      </span>
                      <span className="min-w-0 px-0.5">
                        <span className="block truncate text-sm font-bold text-white group-hover:text-kl-sky">
                          {g.title}
                        </span>
                        <span className="block truncate text-xs text-subtle">
                          {getGenre(g.genres?.[0] ?? "")?.name ??
                            g.categoryName}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <NativeAd />
        </aside>
      </div>

      {moreGames.length > 0 && (
        <GameShelf
          id="related-heading"
          className="mt-9"
          icon={
            <Gamepad2 className="h-8 w-8 text-kl-violet" strokeWidth={2.2} />
          }
          title="Related"
          accent="Games"
          href={libraryCategoryHref(game.categorySlug)}
          hrefLabel={`More ${game.categoryName}`}
          games={moreGames}
        />
      )}
    </div>
  );
}

function InfoCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-surface/80 p-5 ring-1 ring-white/[0.06]">
      <h2 className="mb-3 flex items-center gap-2.5 font-heading text-lg font-bold text-white">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06]"
          aria-hidden="true"
        >
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
