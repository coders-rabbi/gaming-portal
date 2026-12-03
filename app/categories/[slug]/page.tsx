import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CATEGORIES, getCategoryBySlug } from '@/data/categories';
import { getGamesByCategory } from '@/data/games';
import { CategoryIcon, CategoryCard } from '@/components/portal/CategoryCard';
import { GameGrid } from '@/components/portal/GameGrid';

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ slug: category.slug }));
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const categoryGames = getGamesByCategory(category.slug);
  const relatedCategories = CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb Back Link */}
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A7B4D6] hover:text-[#55C8F5] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>All Categories</span>
      </Link>

      {/* Category Hero Illustration Banner */}
      <section className="bg-[#121F4A] rounded-2xl border border-white/10 p-6 sm:p-8 shadow-[0_2px_12px_rgba(23,37,84,0.04)] mb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-3 text-xs font-semibold text-[#55C8F5]">
              <span>Category Collection</span>
              <span aria-hidden="true">·</span>
              <span>{category.ageFocus}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{category.gameCount} total games</span>
            </div>

            <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-white">
              {category.name}
            </h1>

            <p className="text-sm sm:text-base text-[#A7B4D6] leading-relaxed max-w-2xl">
              {category.description}
            </p>
          </div>

          {/* Custom Category Illustration Card */}
          <div className="lg:col-span-4 flex justify-start lg:justify-end">
            <div
              className={`w-full max-w-[260px] rounded-2xl ${category.softBgClass} border border-white/10 p-6 flex items-center gap-4`}
            >
              <div
                className={`w-14 h-14 rounded-xl bg-[#121F4A] shadow-xs ${category.iconColorClass} flex items-center justify-center shrink-0`}
              >
                <CategoryIcon iconKey={category.iconKey} className="w-7 h-7" />
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-white tabular-nums">
                  {category.gameCount}
                </p>
                <p className="text-xs font-medium text-[#A7B4D6]">
                  Curated Activities
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Games in Category */}
      <section aria-label={`${category.name} collection`} className="mb-12">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-heading text-2xl font-bold text-white">
            Featured in {category.name}
          </h2>
          <span className="text-xs sm:text-sm text-[#A7B4D6] font-mono tabular-nums">
            {categoryGames.length} playable previews shown
          </span>
        </div>

        <GameGrid games={categoryGames} columns={3} priorityCount={3} ads={3} />
      </section>

      {/* Related Categories */}
      <section aria-label="Related categories">
        <h2 className="font-heading text-xl sm:text-2xl font-bold text-white mb-5">
          Related Categories
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {relatedCategories.map((related, idx) => (
            <CategoryCard key={related.slug} category={related} index={idx} />
          ))}
        </div>
      </section>
    </div>
  );
}
