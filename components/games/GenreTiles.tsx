import Link from 'next/link';
import { GENRE_ICONS } from '@/components/games/icons';
import { genreHref } from '@/lib/collections';
import type { Genre } from '@/data/collections';

interface GenreTilesProps {
  genres: { genre: Genre; count: number }[];
  /** "row" scrolls sideways on phones; "grid" always wraps. */
  layout?: 'row' | 'grid';
}

/** Colourful icon tiles that link to each genre (or its folder category). */
export function GenreTiles({ genres, layout = 'row' }: GenreTilesProps) {
  const container =
    layout === 'row'
      ? 'no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-2 -my-2 snap-x scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:scroll-px-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(100px,1fr))] lg:overflow-visible lg:px-0'
      : 'grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-[repeat(auto-fill,minmax(130px,1fr))]';

  return (
    <ul className={container}>
      {genres.map(({ genre, count }) => {
        const Icon = GENRE_ICONS[genre.icon];
        return (
          <li key={genre.slug} className={layout === 'row' ? 'w-[100px] shrink-0 snap-start lg:w-auto' : ''}>
            <Link
              href={genreHref(genre)}
              className="group relative flex aspect-[1/0.9] flex-col items-center justify-end overflow-hidden rounded-2xl p-2.5 pb-3 text-center ring-1 ring-white/15 shadow-[0_10px_22px_-14px_rgba(0,0,0,0.9)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:ring-white/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-kl-sky"
              style={{
                background: `linear-gradient(160deg, ${genre.colors[0]} 0%, ${genre.colors[1]} 100%)`,
              }}
            >
              {/* glossy top light */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-6 left-1/2 h-16 w-24 -translate-x-1/2 rounded-full bg-black/25 blur-xl"
              />
              <span className="absolute right-2 top-2 rounded-full bg-black/25 px-1.5 text-[10px] font-extrabold tabular-nums text-white/90">
                {count}
              </span>
              <Icon
                className="relative mb-auto mt-2 h-8 w-8 sm:h-9 sm:w-9 text-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span className="relative font-heading text-[14px] sm:text-[15px] font-bold leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
                {genre.name}
              </span>
              <span className="sr-only">
                , {count} {count === 1 ? 'game' : 'games'}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
