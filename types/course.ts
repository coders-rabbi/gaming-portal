/** Published courses as the public API returns them (kiduland-server module `course`). */
interface CourseBase {
  id: string;
  title: string;
  /** Web address: /courses/<slug>. */
  slug: string;
  shortDescription: string;
  about: string | null;
  category: string;
  /** "5-7", "8-10", "11-13" or "14-17". */
  ageGroup: string;
  type: string;
  language: string;
  tags: string[];
  thumbnailUrl: string | null;
  publishedAt: string | null;
  updated_at: string;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface CourseSummary extends CourseBase {
  lessonCount: number;
  durationSeconds: number;
}

export interface PublicLesson {
  id: string;
  title: string;
  order: number;
  durationSeconds: number | null;
  videoUrl: string;
}

export interface PublicCourse extends CourseBase {
  lessons: PublicLesson[];
}
