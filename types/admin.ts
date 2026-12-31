import type { ApiResponse } from "@/services/apiClient";
import type { AuthTokens } from "@/types/auth";

/** The user object in the admin login response (`administrators` table, no password). */
export interface AdminUser {
  id: string;
  name: string;
  email: string;
}

export type AdminLoginResponse = ApiResponse<{ user: AdminUser }> & {
  token: AuthTokens;
};

/* -------------------------------------------------------------------- games */

/** What ends up in the game's game.json (see lib/gameLibrary.ts). */
export interface GameMeta {
  title: string;
  description: string;
  orientation?: "portrait" | "landscape";
  howToPlay: string[];
  tags: string[];
}

export type GameSource =
  | { kind: "zip"; file: File }
  /** A folder picked in the browser; each file keeps its path inside the folder. */
  | { kind: "files"; files: { file: File; path: string }[] };

export interface GameUploadPayload {
  /** Existing category folder, or the slug of a new one. */
  categorySlug: string;
  /** Set only when the category is new. */
  newCategoryName?: string;
  /** Folder name: public/games/<category>/<slug>/ */
  slug: string;
  meta: GameMeta;
  source: GameSource;
  thumbnail?: File;
}

export interface UploadedGame {
  categorySlug: string;
  slug: string;
  playUrl: string;
}

/* ------------------------------------------------------------------ courses */

export type CourseStatus = "draft" | "published";

/** One video of a course (`course_lessons` table). */
export interface CourseLesson {
  id: string;
  title: string;
  /** 1-based position inside the course. */
  order: number;
  videoUrl: string;
  fileName: string;
  /** Bytes. */
  fileSize: number;
  durationSeconds: number | null;
}

/** A video course as the API returns it (`courses` table). */
export interface Course {
  id: string;
  title: string;
  /** Web address: /courses/<slug>. */
  slug: string;
  shortDescription: string;
  /** Longer text for the course page. */
  about: string | null;
  category: string;
  /** "5-7", "8-10", "11-13" or "14-17". */
  ageGroup: string;
  /** Kind of video, e.g. "Animation". */
  type: string;
  language: string;
  tags: string[];
  thumbnailUrl: string | null;
  status: CourseStatus;
  /** ISO date of the first publish. */
  publishedAt: string | null;
  /** Search result title and text. Null = the title and short description are used. */
  seoTitle: string | null;
  seoDescription: string | null;
  lessons: CourseLesson[];
  /** ISO dates. */
  created_at: string;
  updated_at: string;
}

export interface CourseUploadPayload {
  title: string;
  slug: string;
  shortDescription: string;
  about: string;
  category: string;
  ageGroup: string;
  type: string;
  language: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  status: CourseStatus;
  thumbnail: File;
  /** The video is either a file to upload, or one already on the YouTube channel. */
  video?: File;
  youtubeId?: string;
  durationSeconds?: number;
}

/* ----------------------------------------------------------------- overview */

export interface AdminStats {
  games: number;
  categories: number;
  courses: number;
  publishedCourses: number;
  /** Video lessons across every course. */
  videos: number;
  /** Registered learner accounts. */
  learners: number;
}

export type AdminActivityKind = "course" | "lesson" | "game" | "learner";

export interface AdminActivity {
  id: string;
  kind: AdminActivityKind;
  title: string;
  detail?: string;
  /** ISO date. */
  at: string;
}
