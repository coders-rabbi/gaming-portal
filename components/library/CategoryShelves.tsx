import { getGameLibrary } from '@/lib/gameLibrary';
import { CategoryShelf } from '@/components/library/CategoryShelf';

/** Homepage: quick-jump chips, then one scrolling row of games per discovered category. */
export function CategoryShelves() {
  const categories = getGameLibrary();
  if (categories.length === 0) return null;

  return (
    <div className="py-10 sm:py-12">
      <nav aria-label="Jump to a category" className="mb-8 sm:mb-10">
        <span className="block h-1 w-8 rounded-full bg-[#FFD54F] mb-3" aria-hidden="true" />
        <p className="font-display text-3xl sm:text-4xl font-bold uppercase leading-tight text-ink">
          Pick a Category
        </p>
        <ul className="mt-4 flex gap-2.5 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => (
            <li key={category.slug} className="shrink-0">
              <a
                href={`#category-${category.slug}`}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface border border-line text-sm font-semibold text-ink hover:border-[#FFD54F] hover:bg-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F]"
              >
                {category.name}
                <span className="text-xs font-mono tabular-nums text-subtle">
                  <span className="sr-only">(</span>
                  {category.games.length}
                  <span className="sr-only"> {category.games.length === 1 ? 'game' : 'games'})</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-12 sm:space-y-14">
        {categories.map((category, idx) => (
          <CategoryShelf key={category.slug} category={category} index={idx} />
        ))}
      </div>
    </div>
  );
}
