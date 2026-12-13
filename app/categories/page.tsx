import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FolderOpen, LayoutGrid } from 'lucide-react';
import { getCatalog, getCatalogGames } from '@/lib/catalog';
import { GenreTiles } from '@/components/games/GenreTiles';
import { PageHeader } from '@/components/games/PageHeader';
import { SectionHeader } from '@/components/games/SectionHeader';
import { LibraryThumbnail } from '@/components/library/LibraryThumbnail';
import { genresWithGames } from '@/lib/collections';
import { GENRES } from '@/data/collections';
import { gameKey, libraryCategoryHref } from '@/types/gameLibrary';
import { JsonLd } from '@/components/seo/JsonLd';
import { CATEGORY_SEO, PAGE_SEO, itemListJsonLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ ...PAGE_SEO.categories, path: '/categories' });

export default function CategoriesIndexPage() {
  const categories = getCatalog();
  const games = getCatalogGames();
  const genres = genresWithGames(games).map(({ genre, games: list }) => ({ genre, count: list.length }));

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={itemListJsonLd(
          PAGE_SEO.categories.title,
          '/categories',
          categories.map((c) => ({ name: c.name, path: libraryCategoryHref(c.slug) })),
        )}
      />

      <PageHeader
        icon={<LayoutGrid className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />}
        title="Game"
        accent="Categories"
        description="Pick what you feel like playing."
        breadcrumb={[{ href: '/', label: 'Home' }]}
      />

      {genres.length === 0 ? (
        <div className="rounded-3xl bg-surface py-14 px-6 text-center text-sm text-subtle ring-1 ring-white/[0.06]">
          No categories yet. Add game folders inside <code className="font-mono">public/games/</code>.
        </div>
      ) : (
        <GenreTiles genres={genres} layout="grid" />
      )}

      {categories.length > 0 && (
        <section aria-labelledby="collections-heading" className="mt-10 sm:mt-12">
          <SectionHeader
            id="collections-heading"
            icon={<FolderOpen className="h-7 w-7 text-kl-sky" strokeWidth={2.2} />}
            title="Game"
            accent="Collections"
            tone="sky"
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => {
              const genre = GENRES.find((g) => g.categorySlug === category.slug);
              const previews = category.games.slice(0, 3);
              return (
                <li key={category.slug}>
                  <Link
                    href={libraryCategoryHref(category.slug)}
                    className="group block overflow-hidden rounded-3xl bg-surface ring-1 ring-white/[0.08] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:ring-kl-violet/60 hover:shadow-[0_18px_40px_-16px_rgba(139,92,246,0.6)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-kl-sky"
                  >
                    {/* Artwork collage from the category's real games */}
                    <div className="grid h-36 grid-cols-3 gap-0.5 sm:h-40">
                      {previews.map((g, i) => (
                        <div key={gameKey(g)} className={`relative overflow-hidden ${previews.length === 1 ? 'col-span-3' : i === 0 && previews.length === 2 ? 'col-span-2' : ''}`}>
                          <LibraryThumbnail game={g} />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
                      <div className="min-w-0">
                        <h2 className="font-heading text-xl font-bold text-white">{category.name}</h2>
                        <p className="mt-0.5 text-sm text-subtle line-clamp-1">
                          <span className="font-bold text-ink">
                            {category.games.length} {category.games.length === 1 ? 'game' : 'games'}
                          </span>
                          {' · '}
                          {category.description ?? CATEGORY_SEO[category.slug]?.description ?? genre?.description ?? 'Play now'}
                        </p>
                      </div>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/10 transition-colors group-hover:bg-kl-violet group-hover:ring-kl-violet">
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
