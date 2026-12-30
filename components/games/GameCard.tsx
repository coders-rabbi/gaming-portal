import Link from 'next/link';
import { Play } from 'lucide-react';
import { LibraryThumbnail } from '@/components/library/LibraryThumbnail';
import { GENRE_ICONS } from '@/components/games/icons';
import { PlayCount } from '@/components/games/PlayCount';
import { getGenre } from '@/lib/collections';
import { gameKey, libraryGameHref, type LibraryGame } from '@/types/gameLibrary';

export type GameCardVariant = 'standard' | 'featured' | 'compact';

interface GameCardProps {
  game: LibraryGame;
  variant?: GameCardVariant;
  priority?: boolean;
  isNew?: boolean;
  /** Hide the genre chip (e.g. on a page that is already about that genre). */
  showGenre?: boolean;
  className?: string;
}

/** The genre a card shows: the first one, which for folder genres is the folder itself. */
function primaryGenre(game: LibraryGame) {
  for (const slug of game.genres ?? []) {
    const genre = getGenre(slug);
    if (genre) return genre;
  }
  return undefined;
}

/**
 * KiduLand's game card: artwork first, title and genre over a soft gradient,
 * and a play button that lights up on hover. The whole card is one link.
 */
export function GameCard({
  game,
  variant = 'standard',
  priority = false,
  isNew = false,
  showGenre = true,
  className = '',
}: GameCardProps) {
  const genre = showGenre && variant !== 'compact' ? primaryGenre(game) : undefined;
  const GenreIcon = genre ? GENRE_ICONS[genre.icon] : null;
  const compact = variant === 'compact';
  const featured = variant === 'featured';

  return (
    <Link
      href={libraryGameHref(game)}
      aria-label={`Play ${game.title}`}
      className={`group relative block aspect-video w-full overflow-hidden rounded-2xl bg-surface ring-1 ring-white/10 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.6)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:ring-2 hover:ring-kl-violet/80 hover:shadow-[0_18px_40px_-12px_rgba(139,92,246,0.55)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-kl-sky ${className}`}
    >
      <LibraryThumbnail game={game} priority={priority} />

      {/* Readability gradient under the title */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1024]/95 via-[#0B1024]/55 to-transparent ${
          compact ? 'h-2/3' : 'h-3/4'
        }`}
      />

      {isNew && (
        <span className="absolute left-2.5 top-2.5 rounded-full bg-kl-lime px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1A2E05] shadow-md">
          New
        </span>
      )}

      <PlayCount
        gameKey={gameKey(game)}
        className={`absolute right-2.5 top-2.5 ${compact ? 'text-[10px]' : ''}`}
      />

      <div
        className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 ${
          compact ? 'p-2.5' : featured ? 'p-4 sm:p-5' : 'p-3 sm:p-3.5'
        }`}
      >
        <div className="min-w-0">
          {genre && GenreIcon && (
            <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold text-white/90 ring-1 ring-white/10 backdrop-blur-sm">
              <GenreIcon className="h-3 w-3" style={{ color: genre.colors[0] }} aria-hidden="true" />
              {genre.name}
            </span>
          )}
          <h3
            className={`font-heading font-bold leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] ${
              compact
                ? 'text-[13px] sm:text-sm line-clamp-1'
                : featured
                  ? 'text-lg sm:text-2xl line-clamp-2'
                  : 'text-[15px] sm:text-[17px] line-clamp-1'
            }`}
          >
            {game.title}
          </h3>
        </div>

        <span
          aria-hidden="true"
          className={`flex shrink-0 items-center justify-center rounded-full bg-kl-violet text-white shadow-[0_6px_18px_rgba(139,92,246,0.6)] ring-2 ring-white/20 transition-all duration-300 group-hover:scale-110 group-hover:bg-[#9D74F8] ${
            compact
              ? 'h-8 w-8 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100'
              : featured
                ? 'h-12 w-12 sm:h-14 sm:w-14'
                : 'h-10 w-10 sm:h-11 sm:w-11'
          }`}
        >
          <Play className={`fill-current ${compact ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-5 sm:w-5'} translate-x-[1px]`} />
        </span>
      </div>
    </Link>
  );
}

/** Placeholder card while a client-side collection is reading saved data. */
export function GameCardSkeleton({ className = '' }: { className?: string }) {
  return <div className={`aspect-video w-full rounded-2xl kl-skeleton ${className}`} aria-hidden="true" />;
}
