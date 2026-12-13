import Link from 'next/link';
import { Flame, Ghost } from 'lucide-react';
import { GameShelf } from '@/components/games/GameShelf';
import { getCatalogGames } from '@/lib/catalog';
import { popularGames } from '@/lib/collections';

export default function NotFound() {
  const games = getCatalogGames();
  const popular = popularGames(games);

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-10 pb-4">
      <div className="mx-auto mb-12 max-w-lg text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-kl-violet to-kl-sky text-white shadow-[0_12px_30px_-10px_rgba(139,92,246,0.8)]">
          <Ghost className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="font-heading text-3xl font-bold text-white">Oops! This page ran away.</h1>
        <p className="mt-2 text-subtle">The game or page you were looking for isn&apos;t here. Try one of these instead!</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-full bg-kl-violet px-5 font-bold text-white hover:bg-[#9D74F8]"
          >
            Go Home
          </Link>
          <Link
            href="/games"
            className="inline-flex h-11 items-center rounded-full bg-white/[0.06] px-5 font-bold text-white ring-1 ring-white/10 hover:bg-white/[0.12]"
          >
            All Games
          </Link>
        </div>
      </div>
      <GameShelf
        id="notfound-popular-heading"
        icon={<Flame className="h-8 w-8 fill-kl-orange/90 text-kl-orange" />}
        title="Popular"
        accent="Games"
        href="/collections/popular"
        games={popular}
      />
    </div>
  );
}
