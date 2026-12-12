import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Gamepad2 } from 'lucide-react';
import { getGameLibrary } from '@/lib/gameLibrary';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';
import { categoryAccent, gameCountLabel, libraryCategoryHref } from '@/types/gameLibrary';
import { JsonLd } from '@/components/seo/JsonLd';
import { PAGE_SEO, itemListJsonLd, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ ...PAGE_SEO.categories, path: '/categories' });

export default function CategoriesIndexPage() {
  const categories = getGameLibrary();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <JsonLd
        data={itemListJsonLd(
          PAGE_SEO.categories.title,
          '/categories',
          categories.map((c) => ({ name: c.name, path: libraryCategoryHref(c.slug) })),
        )}
      />
      <div className="mb-8">
        <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-ink">
          Game Categories
        </h1>
        <p className="mt-2 text-sm sm:text-base text-subtle max-w-2xl">
          Choose a category to discover games matched to your curiosity and favorite way to play.
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-line py-14 px-6 text-center text-sm text-subtle">
          No categories yet. Add game folders inside <code className="font-mono">public/games/</code>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={libraryCategoryHref(category.slug)}
              className="group flex flex-col justify-between p-6 rounded-2xl bg-surface border border-line shadow-[0_2px_10px_rgba(23,37,84,0.03)] hover:shadow-[0_12px_28px_rgba(53,99,233,0.1)] hover:border-[#FFD54F]/40 transition-all duration-200"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl ${categoryAccent(category.slug)} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Gamepad2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-subtle">
                    {gameCountLabel(category.games.length)}
                  </span>
                </div>

                <h2 className="mt-4 font-heading text-xl font-bold text-ink group-hover:text-link transition-colors">
                  {category.name}
                </h2>
                <p className="mt-2.5 text-sm text-subtle leading-relaxed line-clamp-3">
                  {category.description ?? category.games.map((g) => g.title).join(' · ')}
                </p>
              </div>

              <div className="mt-5 pt-3.5 border-t border-line flex items-center justify-between text-xs font-semibold text-link">
                <span>Browse {category.name} games</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-10">
        <AdvertisementPlaceholder variant="banner" />
      </div>
    </div>
  );
}
