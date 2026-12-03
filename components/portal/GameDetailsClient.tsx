"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Gamepad2,
  Heart,
  Maximize2,
  Minimize2,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { GameThumbnail } from "@/components/portal/GameThumbnail";
import { GameGrid } from "@/components/portal/GameGrid";
import { AdvertisementPlaceholder } from "@/components/portal/AdvertisementPlaceholder";
import { SidebarAds } from "@/components/portal/AdSlots";
import { usePortal } from "@/components/portal/PortalProvider";
import { CategoryIcon } from "@/components/portal/CategoryCard";
import { Button } from "@/components/ui/button";
import type { Category, Game } from "@/types/portal";

interface GameDetailsClientProps {
  game: Game;
  category?: Category;
  recommendedGames: Game[];
}

export function GameDetailsClient({
  game,
  category,
  recommendedGames,
}: GameDetailsClientProps) {
  const { isFavorite, toggleFavorite, recordGamePreview } = usePortal();
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const favorited = isFavorite(game.slug);
  const hasGame = Boolean(game.gameUrl);

  useEffect(() => {
    recordGamePreview(game.slug);
  }, [game.slug, recordGamePreview]);

  // অন্য গেম পেজে গেলে প্লে অবস্থা রিসেট
  useEffect(() => {
    setIsPlaying(false);
    setPreviewExpanded(false);
  }, [game.slug]);

  // Esc চাপলেও ফুলস্ক্রিন অবস্থা ঠিক থাকবে
  useEffect(() => {
    const onChange = () =>
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const handlePlay = useCallback(() => setIsPlaying(true), []);

  const handleFrameLoad = useCallback(() => {
    // কীবোর্ড কী (Arrow/Space/W/S) সরাসরি গেমে পৌঁছানোর জন্য
    iframeRef.current?.focus();
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (hasGame && el && el.requestFullscreen) {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await el.requestFullscreen();
          iframeRef.current?.focus();
        }
        return;
      } catch {
        // সাপোর্ট না থাকলে নিচের fallback
      }
    }
    setPreviewExpanded((prev) => !prev);
  }, [hasGame]);

  const expandedNow = isFullscreen || previewExpanded;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#A7B4D6] mb-5">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 font-semibold text-[#A7B4D6] hover:text-[#55C8F5] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All Games</span>
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/categories/${game.categorySlug}`}
          className="font-semibold text-[#55C8F5] hover:underline"
        >
          {game.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-white font-medium truncate">
          {game.title}
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Main Game Stage & Info Column */}
        <div className="xl:col-span-9 space-y-6">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className={`bg-[#121F4A] rounded-2xl border border-white/10 shadow-[0_6px_24px_rgba(23,37,84,0.06)] overflow-hidden transition-all ${
              previewExpanded ? "ring-2 ring-[#FFD54F]/35" : ""
            }`}
          >
            {/* Visual Stage Viewport (এই div-ই ফুলস্ক্রিন হয়) */}
            <div
              ref={stageRef}
              className={`relative w-full overflow-hidden bg-[#172554] ${
                isFullscreen
                  ? "h-full"
                  : previewExpanded
                    ? "aspect-[16/10] sm:aspect-[2/1]"
                    : "aspect-video"
              }`}
            >
              {hasGame && isPlaying ? (
                /* ---------- আসল গেম ---------- */
                <iframe
                  ref={iframeRef}
                  src={game.gameUrl}
                  title={game.title}
                  tabIndex={0}
                  onLoad={handleFrameLoad}
                  allow="fullscreen; autoplay; gamepad"
                  sandbox="allow-scripts allow-same-origin allow-pointer-lock"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full border-0 bg-[#0e131b]"
                />
              ) : (
                <>
                  <GameThumbnail game={game} priority />

                  {/* Soft readability scrim */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#172554]/80 via-[#172554]/45 to-[#172554]/25"
                  />

                  <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6">
                    {hasGame ? (
                      /* ---------- Play কার্ড ---------- */
                      <div className="w-full max-w-md rounded-2xl bg-[#121F4A]/95 backdrop-blur-md border border-white/10 p-5 sm:p-7 text-center shadow-[0_18px_40px_rgba(23,37,84,0.28)]">
                        <div className="w-12 h-12 rounded-xl bg-[#FFD54F] text-[#172554] flex items-center justify-center mx-auto mb-3.5 shadow-sm">
                          <Gamepad2 className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <h2 className="font-heading text-xl sm:text-2xl font-bold text-white">
                          {game.title}
                        </h2>
                        <p className="mt-1.5 text-xs sm:text-sm text-[#A7B4D6] leading-relaxed">
                          Ready to play? Click the button to start the game.
                        </p>
                        <Button
                          type="button"
                          onClick={handlePlay}
                          className="mt-4 h-11 px-6 rounded-xl bg-[#FFD54F] hover:bg-[#FFC928] text-[#172554] font-semibold gap-2 cursor-pointer"
                        >
                          <Play
                            className="w-4 h-4 fill-white"
                            aria-hidden="true"
                          />
                          <span>Play Now</span>
                        </Button>
                      </div>
                    ) : (
                      /* ---------- Coming Soon (আগের মতোই) ---------- */
                      <div className="w-full max-w-md rounded-2xl bg-[#121F4A]/95 backdrop-blur-md border border-white/10 p-5 sm:p-7 text-center shadow-[0_18px_40px_rgba(23,37,84,0.28)]">
                        <div className="w-12 h-12 rounded-xl bg-[#FFD54F] text-[#172554] flex items-center justify-center mx-auto mb-3.5 shadow-sm">
                          <Gamepad2 className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#55C8F5]">
                          Game Preview
                        </p>
                        <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-white">
                          Coming Soon
                        </h2>
                        <p className="mt-2 text-xs sm:text-sm text-[#A7B4D6] leading-relaxed">
                          Interactive gameplay for <strong>{game.title}</strong>{" "}
                          is scheduled for integration in the next release
                          phase. Explore instructions and skills below!
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Stage Control Bar */}
            <div className="px-4 sm:px-6 py-4 bg-[#121F4A] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display uppercase text-2xl sm:text-[28px] font-bold text-white">
                  {game.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#A7B4D6]">
                  <Link
                    href={`/categories/${game.categorySlug}`}
                    className="font-semibold text-[#55C8F5] hover:underline"
                  >
                    {game.categoryName}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>Ages {game.ageRange}</span>
                  <span aria-hidden="true">·</span>
                  <span>{game.difficulty}</span>
                  {game.rating > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-white tabular-nums">
                        <Star
                          className="w-3.5 h-3.5 fill-[#FFD54F] text-[#D97706]"
                          aria-hidden="true"
                        />
                        {game.rating.toFixed(1)}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {game.playCountLabel}
                  </span>
                </div>
              </div>

              {/* Action Controls: Favorite + Fullscreen */}
              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => toggleFavorite(game.slug)}
                  aria-pressed={favorited}
                  className={`h-10 px-4 rounded-xl font-semibold gap-2 cursor-pointer ${
                    favorited
                      ? "border-[#E11D48]/35 bg-[#E11D48]/15 text-[#FB7185] hover:bg-[#E11D48]/25"
                      : "border-white/15 text-white hover:bg-[#1B2B5E]"
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${favorited ? "fill-[#E11D48]" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{favorited ? "Favorited" : "Favorite"}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={toggleFullscreen}
                  aria-label={
                    expandedNow ? "Exit fullscreen" : "Enter fullscreen"
                  }
                  title="Fullscreen"
                  className="h-10 px-3.5 rounded-xl border-white/15 text-white hover:bg-[#1B2B5E] gap-2 cursor-pointer"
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

          {/* Game Details Ad Placeholder */}
          <AdvertisementPlaceholder variant="details" />

          {/* Description & Instructions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* About the Game */}
            <section className="bg-[#121F4A] rounded-2xl border border-white/10 p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#243670] text-[#55C8F5] flex items-center justify-center">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-heading text-lg font-bold text-white">
                  About This Game
                </h2>
              </div>

              <p className="text-sm sm:text-[15px] text-[#A7B4D6] leading-relaxed">
                {game.fullDescription}
              </p>

              <div className="pt-3 border-t border-white/10">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A7B4D6] mb-2.5">
                  Skills You Will Practice
                </p>
                <ul className="space-y-1.5">
                  {game.learningOutcomes.map((skill) => (
                    <li
                      key={skill}
                      className="flex items-center gap-2 text-sm font-medium text-white"
                    >
                      <Sparkles
                        className="w-3.5 h-3.5 text-[#48C78E] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* How to Play */}
            <section className="bg-[#121F4A] rounded-2xl border border-white/10 p-6 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#48C78E]/15 text-[#6EE7A8] flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="font-heading text-lg font-bold text-white">
                    How to Play
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#A7B4D6]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {game.estimatedMinutes}
                </span>
              </div>

              <ol className="space-y-3">
                {game.howToPlay.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 text-sm text-[#A7B4D6] leading-relaxed"
                  >
                    <span className="w-6 h-6 rounded-lg bg-[#1B2B5E] border border-white/15 text-xs font-bold font-mono tabular-nums text-[#55C8F5] flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        {/* Right Sidebar: Category Info + Sidebar Ad */}
        <aside className="xl:col-span-3 flex flex-col gap-6">
          {category && (
            <div className="bg-[#121F4A] rounded-2xl border border-white/10 p-5 shadow-[0_2px_10px_rgba(23,37,84,0.03)] space-y-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A7B4D6]">
                Category Info
              </p>
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl ${category.softBgClass} ${category.iconColorClass} flex items-center justify-center shrink-0`}
                >
                  <CategoryIcon
                    iconKey={category.iconKey}
                    className="w-5 h-5"
                  />
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold text-white">
                    {category.name}
                  </h3>
                  <p className="text-xs text-[#A7B4D6] font-mono tabular-nums">
                    {category.gameCount} games · {category.ageFocus}
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#A7B4D6] leading-relaxed">
                {category.description}
              </p>
              <Link
                href={`/categories/${category.slug}`}
                className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-[#1B2B5E] border border-white/15 text-xs font-semibold text-[#55C8F5] hover:bg-[#243670] transition-colors"
              >
                Explore All {category.name}
              </Link>
            </div>
          )}

          <SidebarAds />
        </aside>
      </div>

      {/* Recommended Games */}
      <section
        aria-label="Recommended games"
        className="mt-14 pt-10 border-t border-white/10"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-heading text-2xl font-bold text-white">
              Recommended Games
            </h2>
            <p className="text-sm text-[#A7B4D6] mt-1">
              More playful challenges picked just for you.
            </p>
          </div>
          <Link
            href="/games"
            className="text-sm font-semibold text-[#55C8F5] hover:underline whitespace-nowrap shrink-0"
          >
            Browse All
          </Link>
        </div>
        <GameGrid games={recommendedGames} columns={4} />
      </section>
    </div>
  );
}
