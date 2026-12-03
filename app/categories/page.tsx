import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES } from '@/data/categories';
import { CategoryIcon } from '@/components/portal/CategoryCard';
import { AdvertisementPlaceholder } from '@/components/portal/AdvertisementPlaceholder';

export default function CategoriesIndexPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-white">
          Game Categories
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#A7B4D6] max-w-2xl">
          Choose a learning world to discover games matched to your child&apos;s curiosity, grade level, and favorite subjects.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((category) => (
          <Link
            key={category.slug}
            href={`/categories/${category.slug}`}
            className="group flex flex-col justify-between p-6 rounded-2xl bg-[#121F4A] border border-white/10 shadow-[0_2px_10px_rgba(23,37,84,0.03)] hover:shadow-[0_12px_28px_rgba(53,99,233,0.1)] hover:border-[#FFD54F]/40 transition-all duration-200"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div
                  className={`w-12 h-12 rounded-xl ${category.softBgClass} ${category.iconColorClass} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
                >
                  <CategoryIcon iconKey={category.iconKey} className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono tabular-nums text-[#A7B4D6]">
                  {category.gameCount} games
                </span>
              </div>

              <h2 className="mt-4 font-heading text-xl font-bold text-white group-hover:text-[#55C8F5] transition-colors">
                {category.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#55C8F5]">
                {category.ageFocus}
              </p>
              <p className="mt-2.5 text-sm text-[#A7B4D6] leading-relaxed">
                {category.description}
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#55C8F5]">
              <span>Browse {category.shortName} games</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-10">
        <AdvertisementPlaceholder variant="banner" />
      </div>
    </div>
  );
}
