import type { Metadata } from "next";
import { Flame, LayoutGrid, Star } from "lucide-react";
import { GameShelf } from "@/components/games/GameShelf";
import { GenreTiles } from "@/components/games/GenreTiles";
import { EducationalShowcase } from "@/components/games/EducationalShowcase";
import { PersonalShelves } from "@/components/games/PersonalShelves";
import { SectionHeader } from "@/components/games/SectionHeader";
import { NativeAd } from "@/components/ads/NativeAd";
import { GENRE_ICONS } from "@/components/games/icons";
import { DailyQuizSection } from "@/components/portal/DailyQuizSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCatalog, getCatalogGames } from "@/lib/catalog";
import {
  genreHref,
  genresWithGames,
  newGameKeys,
  newestGames,
  popularGames,
  subjectsWithGames,
} from "@/lib/collections";
import { SITE_CONFIG, SITE_URL, absoluteUrl, pageMetadata } from "@/lib/seo";
import { libraryCategoryHref } from "@/types/gameLibrary";
import AdBanner from "@/components/ads/AdBanner";

export const metadata: Metadata = pageMetadata({
  description: SITE_CONFIG.description,
  path: "/",
});

const homeJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: SITE_URL,
    description: SITE_CONFIG.description,
    inLanguage: ["en", "bn"],
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_CONFIG.name,
    url: SITE_URL,
    logo: absoluteUrl("/brand/icon-512.png"),
  },
];

/** Genre rows lower on the page: only genres with enough games to fill a row. */
const GENRE_ROWS = ["action", "puzzle", "racing", "creative"];
const MIN_ROW_GAMES = 3;

export default function HomePage() {
  const categories = getCatalog();
  const games = getCatalogGames();
  const newKeys = [...newGameKeys(games)];
  const popular = popularGames(games);
  const genres = genresWithGames(games);
  const educational = categories.find((c) => c.slug === "educational");
  const subjects = subjectsWithGames(games);
  const newest = newestGames(games).slice(0, 14);
  const genreRows = genres.filter(
    (g) => GENRE_ROWS.includes(g.genre.slug) && g.games.length >= MIN_ROW_GAMES,
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4 space-y-9 sm:space-y-10">
      <JsonLd data={homeJsonLd} />
      <h1 className="sr-only">KiduLand — free online games for kids</h1>

      {/* 1. Popular — the very first thing on screen */}
      <GameShelf
        id="popular-heading"
        icon={
          <Flame className="h-8 w-8 fill-kl-orange/90 text-kl-orange drop-shadow-[0_4px_12px_rgba(251,146,60,0.45)]" />
        }
        title="Popular"
        accent="Games"
        href="/collections/popular"
        games={popular.length > 0 ? popular : games}
        priorityCount={6}
        newKeys={newKeys}
      />

      {/* 2. Categories */}
      {genres.length > 0 && (
        <section aria-labelledby="categories-heading">
          <SectionHeader
            id="categories-heading"
            icon={
              <LayoutGrid
                className="h-8 w-8 text-kl-violet drop-shadow-[0_4px_12px_rgba(139,92,246,0.45)]"
                strokeWidth={2.4}
              />
            }
            title="Game"
            accent="Categories"
            href="/categories"
          />
          <GenreTiles
            genres={genres.map(({ genre, games: g }) => ({
              genre,
              count: g.length,
            }))}
          />
        </section>
      )}

      {/* 3. Educational */}
      {educational && (
        <EducationalShowcase
          games={newestGames(educational.games)}
          allGames={games}
          subjects={subjects}
          href={libraryCategoryHref(educational.slug)}
          newKeys={newKeys}
        />
      )}

      {/* 4. New */}
      <GameShelf
        id="new-heading"
        icon={
          <Star className="h-8 w-8 fill-kl-yellow text-kl-yellow drop-shadow-[0_4px_12px_rgba(250,204,21,0.4)]" />
        }
        title="New"
        accent="Games"
        href="/collections/new"
        games={newest}
        variant="compact"
        newKeys={newKeys}
      />

      {/* 5. This visitor's own games (only when there are any) */}
      <PersonalShelves />

      {/* 6. More collections by genre */}
      {genreRows.map(({ genre, games: rowGames }) => {
        const Icon = GENRE_ICONS[genre.icon];
        return (
          <GameShelf
            key={genre.slug}
            id={`genre-${genre.slug}-heading`}
            icon={
              <Icon
                className="h-7 w-7"
                style={{ color: genre.colors[0] }}
                strokeWidth={2.4}
              />
            }
            title={genre.name}
            accent="Games"
            tone="sky"
            href={genreHref(genre)}
            games={rowGames}
            showGenre={false}
            newKeys={newKeys}
          />
        );
      })}

      <AdBanner />

      <div className="border-t border-white/[0.06] pt-2">
        <DailyQuizSection />
      </div>
    </div>
  );
}
