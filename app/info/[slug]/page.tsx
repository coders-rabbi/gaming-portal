import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';

const INFO_PAGES: Record<
  string,
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  about: {
    title: 'About BrightPlay',
    subtitle: 'Play for Fun with Learn — designed for curious minds aged 5 to 15.',
    sections: [
      {
        heading: 'Our Mission',
        body: 'BrightPlay brings together classic game discovery with thoughtfully structured educational concepts across mathematics, reading, science, memory, and creative logic.',
      },
      {
        heading: 'Built for Ages 5–15',
        body: 'Every game listing includes clear age guidance, skill outcomes, and calm, readable interfaces suitable for independent exploration at home or in the classroom.',
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    subtitle: 'Questions from parents, teachers, or future educational game creators.',
    sections: [
      {
        heading: 'Family & Educator Support',
        body: 'Reach our support team at hello@brightplay.edu for feedback on game categories, classroom suggestions, or accessibility improvements.',
      },
      {
        heading: 'Future Creator Partnerships',
        body: 'We are preparing a dedicated Developer Portal for educators and indie studios who craft safe, browser-based learning games.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Protecting young learners comes first in every part of our design.',
    sections: [
      {
        heading: 'Minimal Local Storage',
        body: 'In this frontend preview, your favorite games and display preferences are stored only in your browser localStorage and never transmitted to external servers.',
      },
      {
        heading: 'No Behavioral Tracking',
        body: 'BrightPlay never uses invasive behavioral ad trackers or third-party data brokers on child-facing pages.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Simple, transparent guidelines for using the BrightPlay portal.',
    sections: [
      {
        heading: 'Educational & Personal Use',
        body: 'BrightPlay is designed for safe, respectful personal and classroom learning discovery. All sample game cards and previews in this build represent upcoming portal content.',
      },
      {
        heading: 'Content Standards',
        body: 'All games added to the platform must meet age-appropriateness, readability, and zero-harassment guidelines.',
      },
    ],
  },
  safety: {
    title: 'Safety Guidelines',
    subtitle: 'Creating a welcoming, ad-safe, and age-appropriate digital playground.',
    sections: [
      {
        heading: 'Curated Kid-Safe Catalog',
        body: 'Every game featured on BrightPlay is reviewed for age suitability, positive feedback loops, and clear educational value before publishing.',
      },
      {
        heading: 'Clear Advertisement Boundaries',
        body: 'Any sponsor placements are clearly labeled "Advertisement" and separated from interactive play areas so children never confuse ads with game buttons.',
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(INFO_PAGES).map((slug) => ({ slug }));
}

// Meta title = page `title`, meta description = `subtitle` + first section (see INFO_PAGES above).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = INFO_PAGES[slug];
  if (!page) return {};
  return pageMetadata({
    // "About BrightPlay" already has the site name; avoid repeating it.
    title: page.title.replace(/\s*BrightPlay$/, ''),
    description: `${page.subtitle} ${page.sections[0]?.body ?? ''}`,
    path: `/info/${slug}`,
  });
}

export default async function InfoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = INFO_PAGES[slug];

  if (!page) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: page.title, path: `/info/${slug}` },
        ])}
      />
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-subtle hover:text-link transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>

      <article className="bg-surface rounded-2xl border border-line p-6 sm:p-10 shadow-[0_2px_12px_rgba(23,37,84,0.04)] space-y-6">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-success">
          <ShieldCheck className="w-4 h-4 text-[#48C78E]" aria-hidden="true" />
          <span>BrightPlay Trust &amp; Portal Information</span>
        </div>

        <header className="space-y-2 pb-6 border-b border-line">
          <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-ink">
            {page.title}
          </h1>
          <p className="text-sm sm:text-base text-subtle">{page.subtitle}</p>
        </header>

        <div className="space-y-6">
          {page.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="font-heading text-xl font-bold text-ink">
                {section.heading}
              </h2>
              <p className="text-sm sm:text-[15px] text-subtle leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
