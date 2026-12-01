import { notFound } from 'next/navigation';
import { GAMES, getGameBySlug, getRecommendedGames } from '@/data/games';
import { getCategoryBySlug } from '@/data/categories';
import { GameDetailsClient } from '@/components/portal/GameDetailsClient';

export function generateStaticParams() {
  return GAMES.map((game) => ({ slug: game.slug }));
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  const category = getCategoryBySlug(game.categorySlug);
  const recommendedGames = getRecommendedGames(game, 4);

  return (
    <GameDetailsClient
      game={game}
      category={category}
      recommendedGames={recommendedGames}
    />
  );
}
