import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Clapperboard, Clock } from 'lucide-react';
import { PageHeader } from '@/components/games/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { formatDuration } from '@/lib/admin/format';
import { PAGE_SEO, itemListJsonLd, pageMetadata } from '@/lib/seo';
import { getPublishedCourses } from '@/services/course';

export const metadata: Metadata = pageMetadata({ ...PAGE_SEO.courses, path: '/courses' });

export default async function CoursesPage() {
  // Courses are added in the admin panel at any time, so never fix this page at build time
  await connection();
  const courses = await getPublishedCourses().catch(() => null);

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={itemListJsonLd(
          PAGE_SEO.courses.title,
          '/courses',
          (courses ?? []).map((c) => ({ name: c.title, path: `/courses/${c.slug}` })),
        )}
      />
      <PageHeader
        icon={<Clapperboard className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />}
        title="Video"
        accent="Courses"
        description="Watch and learn: lessons, stories, songs and experiments."
        breadcrumb={[{ href: '/', label: 'Home' }]}
      />

      {!courses?.length ? (
        <p role="status" className="rounded-3xl bg-surface py-14 px-6 text-center text-sm text-subtle ring-1 ring-white/[0.06]">
          {courses ? 'No courses yet. Please come back soon.' : 'Courses could not be loaded. Please try again in a moment.'}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                href={`/courses/${course.slug}`}
                className="group block h-full overflow-hidden rounded-3xl bg-surface ring-1 ring-white/[0.08] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:ring-kl-violet/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-kl-sky"
              >
                <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-kl-violet/30 to-kl-sky/20">
                  {course.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded thumbnail on the API server
                    <img src={course.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <Clapperboard className="h-10 w-10 text-white/70" aria-hidden="true" />
                  )}
                </div>
                <div className="p-4 sm:p-5">
                  <h2 className="font-heading text-lg font-bold text-white line-clamp-2">{course.title}</h2>
                  <p className="mt-1 text-sm text-subtle line-clamp-2">{course.shortDescription}</p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-ink">
                    <span>{course.category}</span>
                    <span>{course.ageGroup.replace('-', '–')} years</span>
                    {course.durationSeconds > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDuration(course.durationSeconds)}
                      </span>
                    )}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
