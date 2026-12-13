"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Gamepad2,
  Heart,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { LibraryThumbnail } from '@/components/library/LibraryThumbnail';
import { LibraryGameGrid } from '@/components/library/LibraryGameCard';
import { GameLoadingBar } from '@/components/portal/GameLoadingBar';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { SidebarAds } from '@/components/portal/AdSlots';
import { Leaderboard } from '@/components/portal/Leaderboard';
import { usePortal } from '@/components/portal/PortalProvider';
import { Button } from '@/components/ui/button';
import { gameKey, libraryCategoryHref, type LibraryGame } from '@/types/gameLibrary';

interface LibraryGamePlayerProps {
  game: LibraryGame;
  moreGames: LibraryGame[];
}

export function LibraryGamePlayer({ game, moreGames }: LibraryGamePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFrameLoaded, setIsFrameLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { isFavorite, toggleFavorite, recordGamePreview } = usePortal();
  const key = gameKey(game);
  const favorited = isFavorite(key);

  useEffect(() => {
    recordGamePreview(key);
  }, [key, recordGamePreview]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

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
    if (el?.requestFullscreen) {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else {
          if (!isPlaying) setIsPlaying(true);
          await el.requestFullscreen();
          iframeRef.current?.focus();
        }
        return;
      } catch {
        // Fall back to the in-page expanded stage below
      }
    }
    setExpanded((prev) => !prev);
  }, [isPlaying]);

  const expandedNow = isFullscreen || expanded;

  const stageSize = isFullscreen
    ? 'h-full'
    : isPlaying && game.orientation !== 'landscape'
      ? expanded
        ? 'h-[90svh] min-h-[560px]'
        : 'h-[78svh] min-h-[520px] max-h-[780px]'
      : expanded
        ? 'aspect-[16/10] sm:aspect-[2/1]'
        : 'aspect-video';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-subtle mb-5">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 font-semibold text-subtle hover:text-link transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All Games</span>
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={libraryCategoryHref(game.categorySlug)} className="font-semibold text-link hover:underline">
          {game.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink font-medium truncate">{game.title}</span>
      </nav>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-9 space-y-6 min-w-0">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className={`bg-surface rounded-2xl border border-line shadow-[0_6px_24px_rgba(23,37,84,0.06)] overflow-hidden transition-all ${
              expanded ? 'ring-2 ring-[#FFD54F]/35' : ''
            }`}
          >
            <div ref={stageRef} className={`relative w-full overflow-hidden bg-[#172554] ${stageSize}`}>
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
                    sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-modals allow-popups allow-downloads"
                    className="absolute inset-0 h-full w-full border-0 bg-[#0e131b]"
                  />
                  <GameLoadingBar
                    key={`${game.playUrl}-${reloadKey}`}
                    title={game.title}
                    isLoaded={isFrameLoaded}
                    backdrop={<LibraryThumbnail game={game} priority />}
                  />
                </>
              ) : (
                <>
                  <LibraryThumbnail game={game} priority />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#172554]/80 via-[#172554]/45 to-[#172554]/25"
                  />
                  <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25, delay: 0.1 }}
                      className="w-full max-w-md rounded-2xl bg-surface/95 backdrop-blur-md border border-line p-5 sm:p-7 text-center shadow-[0_18px_40px_rgba(23,37,84,0.28)]"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#FFD54F] text-[#172554] flex items-center justify-center mx-auto mb-3.5 shadow-sm">
                        <Gamepad2 className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">{game.title}</h2>
                      <p className="mt-1.5 text-xs sm:text-sm text-subtle leading-relaxed">
                        Ready to play? Click the button to start the game.
                      </p>
                      <Button
                        type="button"
                        onClick={() => setIsPlaying(true)}
                        className="mt-4 h-11 px-6 rounded-xl bg-[#FFD54F] hover:bg-[#FFC928] text-[#172554] font-semibold gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Play Now</span>
                      </Button>
                    </motion.div>
                  </div>
                </>
              )}
            </div>

            {/* Control bar */}
            <div className="px-4 sm:px-6 py-4 bg-surface border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display uppercase text-2xl sm:text-[28px] font-bold text-ink break-words">
                  {game.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-subtle">
                  <Link
                    href={libraryCategoryHref(game.categorySlug)}
                    className="font-semibold text-link hover:underline"
                  >
                    {game.categoryName}
                  </Link>
                  {game.tags.map((tag) => (
                    <React.Fragment key={tag}>
                      <span aria-hidden="true">·</span>
                      <span>{tag}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => toggleFavorite(key)}
                  aria-pressed={favorited}
                  className={`h-10 px-4 rounded-xl font-semibold gap-2 cursor-pointer ${
                    favorited
                      ? 'border-[#E11D48]/35 bg-[#E11D48]/15 text-danger hover:bg-[#E11D48]/25'
                      : 'border-line-strong text-ink hover:bg-soft'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${favorited ? 'fill-[#E11D48]' : ''}`} aria-hidden="true" />
                  <span className="hidden sm:inline">{favorited ? 'Favorited' : 'Favorite'}</span>
                </Button>
                {isPlaying && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={restart}
                    title="Restart game"
                    className="h-10 px-3.5 rounded-xl border-line-strong text-ink hover:bg-soft gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Restart</span>
                  </Button>
                )}
                <a
                  href={game.playUrl}
                  target="_blank"
                  rel="noopener"
                  title="Open in a new tab"
                  className="inline-flex items-center justify-center h-10 px-3.5 rounded-xl border border-line-strong text-sm font-medium text-ink hover:bg-soft gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">New Tab</span>
                </a>
                <Button
                  type="button"
                  variant="outline"
                  onClick={toggleFullscreen}
                  aria-label={expandedNow ? 'Exit fullscreen' : 'Enter fullscreen'}
                  title="Fullscreen"
                  className="h-10 px-3.5 rounded-xl border-line-strong text-ink hover:bg-soft gap-2 cursor-pointer"
                >
                  {expandedNow ? (
                    <>
                      <Minimize2 className="w-4 h-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Compact</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Fullscreen</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.section>

          <AdvertisementPlaceholder variant="details" />

          <div className={`grid grid-cols-1 gap-6 ${game.howToPlay.length > 0 ? 'md:grid-cols-2' : ''}`}>
            <section className="bg-surface rounded-2xl border border-line p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-soft-2 text-link flex items-center justify-center">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-heading text-lg font-bold text-ink">About This Game</h2>
              </div>
              <p className="text-sm sm:text-[15px] text-subtle leading-relaxed">
                {game.description ??
                  `${game.title} is part of the ${game.categoryName} collection. Press Play Now to start, use Fullscreen for the best view, and Restart any time to begin a fresh round.`}
              </p>
            </section>

            {game.howToPlay.length > 0 && (
              <section className="bg-surface rounded-2xl border border-line p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#48C78E]/15 text-success flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="font-heading text-lg font-bold text-ink">How to Play</h2>
                </div>
                <ol className="space-y-3">
                  {game.howToPlay.map((step, index) => (
                    <li key={step} className="flex items-start gap-3 text-sm text-subtle leading-relaxed">
                      <span className="w-6 h-6 rounded-lg bg-soft border border-line-strong text-xs font-bold font-mono tabular-nums text-link flex items-center justify-center shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>

        <aside className="xl:col-span-3 flex flex-col gap-6">
          <Leaderboard gameSlug={key} gameTitle={game.title} />
          <SidebarAds />
        </aside>
      </div>

      {moreGames.length > 0 && (
        <section aria-label="More games" className="mt-14 pt-10 border-t border-line">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-heading text-2xl font-bold text-ink">More Games to Play</h2>
              <p className="text-sm text-subtle mt-1">
                More from {game.categoryName} and the rest of the library.
              </p>
            </div>
            <Link href="/games" className="text-sm font-semibold text-link hover:underline whitespace-nowrap shrink-0">
              Browse All
            </Link>
          </div>
          <LibraryGameGrid games={moreGames} ads={1} />
        </section>
      )}
    </div>
  );
}
