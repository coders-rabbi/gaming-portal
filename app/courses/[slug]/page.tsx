import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { Clapperboard } from 'lucide-react';
import { YouTubePlayer } from '@/components/courses/YouTubePlayer';
import { PageHeader } from '@/components/games/PageHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { formatDuration } from '@/lib/admin/format';
import { absoluteUrl, breadcrumbJsonLd, pageMetadata, shareableImage } from '@/lib/seo';
import { youtubeId } from '@/lib/youtube';
import { getPublishedCourse } from '@/services/course';

type Params = Promise<{ slug: string }>;

/** The page and its metadata ask once per request. */
const loadCourse = cache(async (params: Params) => {
  const { slug } = await params;
  await connection();
  const course = await getPublishedCourse(slug);
  if (!course) notFound();
  return course;
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const course = await loadCourse(params);
  return pageMetadata({
    title: course.seoTitle || course.title,
    description: course.seoDescription || course.shortDescription,
    path: `/courses/${course.slug}`,
    image: shareableImage(course.thumbnailUrl ?? undefined),
    keywords: course.tags,
  });
}

export default async function CoursePage({ params }: { params: Params }) {
  const course = await loadCourse(params);
  const path = `/courses/${course.slug}`;
  const first = course.lessons[0];
  const firstId = first && youtubeId(first.videoUrl);

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-4">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Courses', path: '/courses' },
            { name: course.title, path },
          ]),
          ...(first && course.thumbnailUrl && course.publishedAt
            ? [
                {
                  '@context': 'https://schema.org',
                  '@type': 'VideoObject',
                  name: course.title,
                  description: course.shortDescription,
                  thumbnailUrl: course.thumbnailUrl,
                  uploadDate: course.publishedAt,
                  url: absoluteUrl(path),
                  ...(firstId
                    ? { embedUrl: `https://www.youtube.com/embed/${firstId}` }
                    : { contentUrl: first.videoUrl }),
                },
              ]
            : []),
        ]}
      />
      <PageHeader
        icon={<Clapperboard className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />}
        title={course.title}
        description={course.shortDescription}
        breadcrumb={[
          { href: '/', label: 'Home' },
          { href: '/courses', label: 'Courses' },
        ]}
      />

      <div className="max-w-4xl space-y-6">
        {course.lessons.map((lesson) => {
          const id = youtubeId(lesson.videoUrl);
          return (
            <section key={lesson.id} aria-label={lesson.title}>
              {course.lessons.length > 1 && (
                <h2 className="mb-2 font-heading text-lg font-bold text-white">
                  {lesson.order}. {lesson.title}
                  {lesson.durationSeconds ? (
                    <span className="ml-2 text-sm font-semibold text-subtle">{formatDuration(lesson.durationSeconds)}</span>
                  ) : null}
                </h2>
              )}
              {id ? (
                <YouTubePlayer videoId={id} title={lesson.title} />
              ) : (
                <video src={lesson.videoUrl} controls preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
              )}
            </section>
          );
        })}

        <ul className="flex flex-wrap gap-2 text-xs font-bold text-ink">
          {[course.category, `${course.ageGroup.replace('-', '–')} years`, course.type, course.language].map((item, i) => (
            <li key={i} className="rounded-full bg-white/[0.06] px-3 py-1.5 ring-1 ring-white/10">
              {item}
            </li>
          ))}
        </ul>

        {course.about && (
          <div className="rounded-3xl bg-surface p-5 ring-1 ring-white/[0.06]">
            <h2 className="font-heading text-lg font-bold text-white">About this course</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-subtle">{course.about}</p>
          </div>
        )}
      </div>
    </div>
  );
}
