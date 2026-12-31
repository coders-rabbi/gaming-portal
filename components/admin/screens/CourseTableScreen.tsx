'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Clapperboard, Plus, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { AdminPageHeader, EmptyState, FormError, selectClass, useAdminData } from '@/components/admin/ui';
import { YouTubePlayer } from '@/components/courses/YouTubePlayer';
import { COURSE_CATEGORIES } from '@/lib/admin/courseOptions';
import { youtubeId } from '@/lib/youtube';
import { formatDuration } from '@/lib/admin/format';
import { getAllCourses } from '@/services/admin-course';
import type { Course, CourseStatus } from '@/types/admin';

const HEAD = 'px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-subtle';
const CELL = 'px-4 py-3 text-sm text-subtle';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const courseLength = (course: Course) =>
  course.lessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0);

const NO_COURSES: Course[] = [];

export function CourseTableScreen() {
  const { data, error, loading } = useAdminData(getAllCourses);
  const courses = data ?? NO_COURSES;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [watching, setWatching] = useState<Course | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter(
      (c) =>
        (!category || c.category === category) &&
        (!q || [c.title, c.slug, c.type, c.category, ...c.tags].some((v) => v.toLowerCase().includes(q))),
    );
  }, [courses, query, category]);

  return (
    <>
      <AdminPageHeader
        title="Courses"
        description="Every video course, drafts included."
        actions={
          <Link
            href="/admin/course/add"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-kl-violet px-5 text-sm font-semibold text-white hover:bg-[#9D74F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add course
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-subtle" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search courses"
            placeholder="Search by title, type or tag"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-xl border-line-strong bg-surface pl-10"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={`${selectClass} sm:w-52`}
        >
          <option value="">All categories</option>
          {COURSE_CATEGORIES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <p role="status" className="text-sm tabular-nums text-subtle sm:ml-auto">
          {data && `${visible.length} of ${courses.length} courses`}
        </p>
      </div>

      {watching && <CourseVideo course={watching} onClose={() => setWatching(null)} />}

      {error ? (
        <FormError message={error} />
      ) : loading ? (
        <p role="status" className="py-12 text-center text-sm text-subtle">
          Loading courses...
        </p>
      ) : courses.length === 0 ? (
        <EmptyState icon={Clapperboard} title="No courses yet">
          Use “Add course” to upload the first video.
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={Clapperboard} title="No course found">
          Try another search or category.
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <table className="w-full table-fixed text-left">
            <thead className="border-b border-line">
              <tr>
                <th scope="col" className={HEAD}>Course</th>
                <th scope="col" className={`${HEAD} hidden w-44 md:table-cell`}>Category</th>
                <th scope="col" className={`${HEAD} hidden w-24 md:table-cell`}>Age</th>
                <th scope="col" className={`${HEAD} hidden w-36 xl:table-cell`}>Type</th>
                <th scope="col" className={`${HEAD} hidden w-24 xl:table-cell`}>Length</th>
                <th scope="col" className={`${HEAD} hidden w-32 xl:table-cell`}>Added</th>
                <th scope="col" className={`${HEAD} w-28 sm:w-32`}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {visible.map((course) => {
                const age = course.ageGroup.replace('-', '–');
                return (
                  <tr key={course.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="hidden h-11 w-[78px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-kl-violet/30 to-kl-sky/20 sm:flex">
                          {course.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element -- small table thumbnail from the API server
                            <img src={course.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <Clapperboard className="h-5 w-5 text-white/70" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{course.title}</p>
                          {course.lessons[0] && (
                            <button
                              type="button"
                              onClick={() => setWatching(course)}
                              className="text-xs font-semibold text-link hover:underline"
                            >
                              Watch video
                            </button>
                          )}
                          <p className="hidden truncate text-xs text-subtle md:block">{course.shortDescription}</p>
                          <p className="truncate text-xs text-subtle md:hidden">
                            {course.category} · {age} years
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={`${CELL} hidden truncate md:table-cell`}>{course.category}</td>
                    <td className={`${CELL} hidden tabular-nums md:table-cell`}>{age}</td>
                    <td className={`${CELL} hidden truncate xl:table-cell`}>{course.type}</td>
                    <td className={`${CELL} hidden tabular-nums xl:table-cell`}>
                      {formatDuration(courseLength(course))}
                    </td>
                    <td className={`${CELL} hidden tabular-nums xl:table-cell`}>{formatDate(course.created_at)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={course.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/** The course's first video: from YouTube, or a file on the server or bucket. */
function CourseVideo({ course, onClose }: { course: Course; onClose: () => void }) {
  const url = course.lessons[0].videoUrl;
  const id = youtubeId(url);
  return (
    <div className="mb-4 max-w-2xl space-y-2 rounded-2xl border border-line bg-surface p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm font-bold text-ink">{course.title}</p>
        <button type="button" onClick={onClose} className="text-xs font-semibold text-link hover:underline">
          Close
        </button>
      </div>
      {id ? (
        <YouTubePlayer videoId={id} title={course.title} />
      ) : (
        <video src={url} controls className="aspect-video w-full rounded-xl bg-black" />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: CourseStatus }) {
  const published = status === 'published';
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
        published ? 'bg-kl-lime/15 text-kl-lime' : 'bg-white/[0.08] text-subtle'
      }`}
    >
      {published ? 'Published' : 'Draft'}
    </span>
  );
}
