import { CATEGORIES } from '@/data/categories';
import { CategoryCard } from '@/components/portal/CategoryCard';
import { SectionHeading } from '@/components/portal/SectionHeading';

export function CategoryGrid() {
  return (
    <section id="categories" aria-labelledby="categories-heading" className="py-10 sm:py-12">
      <SectionHeading
        title="Explore Game Categories"
        subtitle="Jump straight into your favorite subject or discover a brand-new challenge."
        actionLabel="View All Categories"
        actionHref="/categories"
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {CATEGORIES.map((category, idx) => (
          <CategoryCard key={category.slug} category={category} index={idx} />
        ))}
      </div>
    </section>
  );
}
