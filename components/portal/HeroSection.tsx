"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Oswald } from 'next/font/google';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Gamepad2, Heart, Pause, Play } from 'lucide-react';
import { usePortal } from '@/components/portal/PortalProvider';
import { useLibrary } from '@/components/library/LibraryProvider';
import { gameGradient } from '@/components/library/LibraryThumbnail';
import { gameKey, libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

const oswald = Oswald({ subsets: ['latin'], weight: ['600', '700'], display: 'swap' });

const SLIDE_MS = 3000;
const EASE = [0.65, 0, 0.35, 1] as const;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SliderState {
  /** Ever-increasing position, so each card keeps a unique key while it travels. */
  step: number;
  previous: number;
  /** Card rectangle the next background grows out of; null means cross-fade. */
  from: (Box & { toWidth: number; toHeight: number }) | null;
}

export function HeroSection() {
  const { games } = useLibrary();
  if (games.length === 0) return null;
  return <HeroCarousel slides={games} />;
}

function HeroCarousel({ slides: SLIDES }: { slides: LibraryGame[] }) {
  const slideAt = (position: number) =>
    SLIDES[((position % SLIDES.length) + SLIDES.length) % SLIDES.length];

  const sectionRef = useRef<HTMLElement>(null);
  const [{ step, previous, from }, setSlider] = useState<SliderState>({
    step: 0,
    previous: 0,
    from: null,
  });
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useReducedMotion();
  const { isFavorite, toggleFavorite } = usePortal();

  const active = slideAt(step);
  const activeKey = gameKey(active);
  const favorited = isFavorite(activeKey);
  const autoplay = !paused && !focused && !reducedMotion && SLIDES.length > 1;

  const goTo = useCallback(
    (target: number) => {
      const section = sectionRef.current;
      const card = section?.querySelector<HTMLElement>(`[data-position="${target}"]`);
      let origin: SliderState['from'] = null;

      if (section && card) {
        const outer = section.getBoundingClientRect();
        const inner = card.getBoundingClientRect();
        origin = {
          top: inner.top - outer.top,
          left: inner.left - outer.left,
          width: inner.width,
          height: inner.height,
          toWidth: outer.width,
          toHeight: outer.height,
        };
      }

      setSlider((current) => ({ step: target, previous: current.step, from: origin }));
    },
    []
  );

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => goTo(step + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, step, goTo]);

  const queue = SLIDES.slice(1).map((_, offset) => step + offset + 1);

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured games"
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      className="relative isolate overflow-hidden bg-[#0F1D47] text-white h-[calc(100svh-109px)] min-h-[620px] max-h-[820px]"
    >
      <h1 className="sr-only">BrightPlay — Play for Fun having Learn</h1>

      {/* Autoplay timer */}
      <div className="absolute inset-x-0 top-0 z-30 h-1" aria-hidden="true">
        {autoplay && (
          <motion.div
            key={step}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: SLIDE_MS / 1000, ease: 'linear' }}
            className="h-full origin-left bg-[#FFD54F]"
          />
        )}
      </div>

      {/* Background: the outgoing slide stays put while the incoming card grows over it */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <Backdrop key={`under-${previous}`} game={slideAt(previous)} />
        <motion.div
          key={`over-${step}`}
          initial={
            from
              ? { top: from.top, left: from.left, width: from.width, height: from.height, borderRadius: 16 }
              : { opacity: step === previous ? 1 : 0 }
          }
          animate={
            from
              ? { top: 0, left: 0, width: from.toWidth, height: from.toHeight, borderRadius: 0 }
              : { opacity: 1 }
          }
          transition={{ duration: 0.9, ease: EASE }}
          onAnimationComplete={() => {
            if (from) setSlider((current) => ({ ...current, previous: current.step, from: null }));
          }}
          className="absolute overflow-hidden shadow-2xl"
          style={from ? undefined : { inset: 0 }}
        >
          <Backdrop game={active} />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1330]/90 via-[#0A1330]/45 to-[#0A1330]/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1330]/80 via-transparent to-transparent" />
      </div>

      <div className="h-full flex flex-col justify-end gap-6 pb-6 pt-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-10 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]">
        {/* Active slide copy */}
        <div key={step} className="px-4 sm:px-6 lg:px-0 lg:col-span-5">
          <Reveal delay={0.1}>
            <span className="block h-1 w-8 rounded-full bg-white mb-3" aria-hidden="true" />
            <p className="text-sm sm:text-lg font-medium text-white/90">
              {active.categoryName}
            </p>
          </Reveal>

          <h2
            className={`${oswald.className} mt-2 text-5xl sm:text-6xl xl:text-7xl font-bold uppercase leading-[1.04]`}
          >
            {active.title.split(' ').map((word, index) => (
              <Reveal key={`${word}-${index}`} delay={0.15 + index * 0.06}>
                {word}
              </Reveal>
            ))}
          </h2>

          <Reveal delay={0.25}>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              {active.description ?? `Play ${active.title} from our ${active.categoryName} collection, free in your browser.`}
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <div className="mt-5 flex items-center gap-4 p-1">
              <button
                type="button"
                onClick={() => toggleFavorite(activeKey)}
                aria-label={favorited ? `Remove ${active.title} from favorites` : `Add ${active.title} to favorites`}
                aria-pressed={favorited}
                title={favorited ? 'Remove from favorites' : 'Add to favorites'}
                className={`w-11 h-11 shrink-0 rounded-full border flex items-center justify-center transition-all active:scale-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F] ${
                  favorited
                    ? 'bg-white border-white text-[#E11D48]'
                    : 'border-white/60 text-white hover:bg-white hover:text-[#E11D48]'
                }`}
              >
                <Heart className={`w-5 h-5 ${favorited ? 'fill-current' : ''}`} aria-hidden="true" />
              </button>
              <Link
                href={libraryGameHref(active)}
                className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#FFD54F] text-[#172554] text-xs font-bold uppercase tracking-wider hover:bg-[#FFC928] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Play Now
              </Link>
            </div>
          </Reveal>
        </div>

        {/* Upcoming cards and controls */}
        <div className="min-w-0 pl-4 sm:pl-6 lg:pl-0 lg:col-span-7 lg:self-end lg:pb-4">
          <ul className="flex gap-3 sm:gap-5 overflow-hidden py-2">
            {queue.map((position) => {
              const game = slideAt(position);
              return (
                <motion.li
                  key={position}
                  layout="position"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="shrink-0"
                >
                  <button
                    type="button"
                    data-position={position}
                    onClick={() => goTo(position)}
                    aria-label={`Show ${game.title}`}
                    className="group relative block w-28 h-40 sm:w-40 sm:h-56 xl:w-48 xl:h-72 overflow-hidden rounded-2xl text-left shadow-[0_18px_36px_rgba(0,0,0,0.45)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFD54F]"
                  >
                    <GameArt game={game} className="transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                      <span className="block h-0.5 w-4 bg-white mb-2" />
                      <span className="block text-[10px] sm:text-xs text-white/80 truncate">
                        {game.categoryName}
                      </span>
                      <span className={`${oswald.className} block text-sm sm:text-xl font-semibold uppercase leading-tight`}>
                        {game.title}
                      </span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>

          <div className="mt-4 flex items-center gap-3 sm:gap-4 pr-4 sm:pr-8">
            <ControlButton label="Previous game" onClick={() => goTo(step - 1)}>
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </ControlButton>
            <ControlButton label="Next game" onClick={() => goTo(step + 1)}>
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </ControlButton>
            <ControlButton label={paused ? 'Start slideshow' : 'Pause slideshow'} onClick={() => setPaused((value) => !value)}>
              {paused ? (
                <Play className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Pause className="w-4 h-4" aria-hidden="true" />
              )}
            </ControlButton>
            <div className="flex-1 h-0.5 bg-white/25" aria-hidden="true">
              <div
                className="h-full bg-[#FFD54F] transition-all duration-700"
                style={{ width: `${((SLIDES.indexOf(active) + 1) / SLIDES.length) * 100}%` }}
              />
            </div>
            <span className={`${oswald.className} text-4xl sm:text-5xl font-bold tabular-nums`}>
              {String(SLIDES.indexOf(active) + 1).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Backdrop({ game }: { game: LibraryGame }) {
  return <GameArt game={game} large />;
}

/** The game's thumbnail if it has one, otherwise its generated gradient artwork. */
function GameArt({
  game,
  large = false,
  className = '',
}: {
  game: LibraryGame;
  large?: boolean;
  className?: string;
}) {
  if (game.thumbnailUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- arbitrary files from public/games
      <img
        src={game.thumbnailUrl}
        alt=""
        className={`absolute inset-0 w-full h-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      className={`absolute inset-0 flex items-center justify-center ${className}`}
      style={{ background: gameGradient(game) }}
    >
      <span className="absolute -top-10 -right-10 w-1/2 aspect-square rounded-full bg-white/10" />
      <span className="absolute -bottom-12 -left-8 w-1/3 aspect-square rounded-full bg-white/10" />
      <Gamepad2
        className={
          large
            ? 'absolute right-[8%] top-1/2 -translate-y-1/2 w-[38vmin] h-[38vmin] text-white/15 hidden lg:block'
            : 'relative w-1/3 h-1/3 -translate-y-1/4 text-white/60'
        }
        aria-hidden="true"
      />
    </span>
  );
}

/** Slides a line of text up from behind a mask. */
function Reveal({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <span className="block overflow-hidden">
      <motion.span
        initial={{ y: '105%' }}
        animate={{ y: 0 }}
        transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="w-11 h-11 shrink-0 rounded-full border border-white/40 flex items-center justify-center hover:bg-white hover:text-[#172554] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F]"
    >
      {children}
    </button>
  );
}
