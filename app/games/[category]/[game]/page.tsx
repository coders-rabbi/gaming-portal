import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllLibraryGames, getGameLibrary, getLibraryGame } from '@/lib/gameLibrary';
import { LibraryGamePlayer } from '@/components/library/LibraryGamePlayer';

type Params = Promise<{ category: string; game: string }>;

export function generateStaticParams() {
  return getGameLibrary().flatMap((c) => c.games.map((g) => ({ category: c.slug, game: g.slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category, game: slug } = await params;
  const game = getLibraryGame(category, slug);
  if (!game) return {};
  return {
    title: `${game.title} — Play on BrightPlay`,
    description: game.description ?? `Play ${game.title} (${game.categoryName}) free in your browser.`,
  };
}

export default async function LibraryGamePage({ params }: { params: Params }) {
  const { category, game: slug } = await params;
  const game = getLibraryGame(category, slug);
  if (!game) notFound();

  // Same-category games first, then the rest of the library.
  const others = getAllLibraryGames().filter(
    (g) => !(g.categorySlug === game.categorySlug && g.slug === game.slug),
  );
  const moreGames = [
    ...others.filter((g) => g.categorySlug === game.categorySlug),
    ...others.filter((g) => g.categorySlug !== game.categorySlug),
  ].slice(0, 8);

  // key: fresh player state (not playing, not expanded) for every game
  return <LibraryGamePlayer key={game.playUrl} game={game} moreGames={moreGames} />;
}
