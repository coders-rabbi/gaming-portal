/**
 * The admin dashboard numbers, game uploads and video courses.
 * Server side: kiduland-server modules admin-dashboard, admin-game, admin-course.
 */
import { api, putFile } from "@/lib/api/client";
import type { ApiResponse } from "@/types/auth";
import type {
  AdminActivity,
  AdminStats,
  Course,
  CourseLesson,
  CourseUploadPayload,
  GameUploadPayload,
  UploadedGame,
} from "@/types/admin";

/** Endpoints (relative to NEXT_PUBLIC_API_URL). All need an admin token. */
export const ENDPOINTS = {
  stats: "/admin/stats",
  activity: "/admin/activity",
  liveUsers: "/admin/live-users",
  games: "/admin/games",
  courses: "/admin/courses",
} as const;

const AUTH = { auth: "admin" } as const;

const unwrap = <T>(res: ApiResponse<T>) => res.data;

/* -------------------------------------------------------------------- games */

export const adminGameService = {
  /**
   * multipart/form-data:
   *   categorySlug, newCategoryName?, slug,
   *   meta      JSON text of game.json,
   *   thumbnail image file (optional),
   *   zip       one .zip with index.html at its root, OR
   *   files     every file of the game folder; each file's name is its path in the folder.
   */
  upload: (
    payload: GameUploadPayload,
    onProgress?: (fraction: number) => void,
  ): Promise<UploadedGame> => {
    const form = new FormData();
    form.append("categorySlug", payload.categorySlug);
    if (payload.newCategoryName) form.append("newCategoryName", payload.newCategoryName);
    form.append("slug", payload.slug);
    form.append("meta", JSON.stringify(payload.meta));
    if (payload.thumbnail) form.append("thumbnail", payload.thumbnail);
    if (payload.source.kind === "zip") {
      form.append("zip", payload.source.file);
    } else {
      for (const { file, path } of payload.source.files) form.append("files", file, path);
    }
    return api
      .post<ApiResponse<UploadedGame>>(ENDPOINTS.games, form, {
        ...AUTH,
        onUploadProgress: onProgress,
      })
      .then(unwrap);
  },
};

/* ------------------------------------------------------------------ courses */

export const adminCourseService = {
  /** Newest first, each with its lessons in order. */
  list: (): Promise<Course[]> =>
    api.get<ApiResponse<Course[]>>(ENDPOINTS.courses, AUTH).then(unwrap),

  /**
   * Saves the course as a draft, uploads the video as its first lesson, then
   * publishes it if asked. So a course is never public without its video, and a
   * failed upload leaves nothing behind.
   *
   * On the live server the video goes from the browser straight to the storage
   * bucket; a server that keeps files on its own disk gets it with the lesson.
   */
  create: async (
    { thumbnail, video, durationSeconds, status, tags, ...text }: CourseUploadPayload,
    onProgress?: (fraction: number) => void,
  ): Promise<Course> => {
    const form = new FormData();
    for (const [key, value] of Object.entries(text)) form.append(key, value);
    form.append("tags", JSON.stringify(tags));
    form.append("thumbnail", thumbnail);
    const course = await api.post<ApiResponse<Course>>(ENDPOINTS.courses, form, AUTH).then(unwrap);
    const url = `${ENDPOINTS.courses}/${course.id}`;

    let lesson: CourseLesson;
    try {
      const direct = await api
        .post<ApiResponse<{ uploadUrl: string; videoKey: string } | undefined>>(
          `${url}/lessons/upload-url`,
          { contentType: video.type, size: video.size },
          AUTH,
        )
        .then(unwrap);
      const details = { title: text.title, durationSeconds };
      if (direct) {
        await putFile(direct.uploadUrl, video, onProgress);
        lesson = await api
          .post<ApiResponse<CourseLesson>>(
            `${url}/lessons`,
            { ...details, videoKey: direct.videoKey, fileName: video.name.slice(-191) },
            AUTH,
          )
          .then(unwrap);
      } else {
        const lessonForm = new FormData();
        lessonForm.append("title", details.title);
        if (durationSeconds) lessonForm.append("durationSeconds", String(durationSeconds));
        lessonForm.append("video", video);
        lesson = await api
          .post<ApiResponse<CourseLesson>>(`${url}/lessons`, lessonForm, {
            ...AUTH,
            onUploadProgress: onProgress,
          })
          .then(unwrap);
      }
    } catch (err) {
      await api.delete(url, AUTH).catch(() => undefined);
      throw err;
    }

    const draft = { ...course, lessons: [lesson] };
    if (status === "draft") return draft;
    // The video is safely stored: if only publishing fails, keep the draft
    return api
      .patch<ApiResponse<Course>>(url, { status }, AUTH)
      .then(unwrap)
      .catch(() => draft);
  },
};

/* ----------------------------------------------------------------- overview */

interface ServerStats {
  courses: number;
  publishedCourses: number;
  videos: number;
  learners: number;
  uploadedGames: number;
}

export const adminOverviewService = {
  /** Game numbers come from the library this site serves (uploads land in it too). */
  stats: async (library: { games: number; categories: number }): Promise<AdminStats> => {
    const server = await api.get<ApiResponse<ServerStats>>(ENDPOINTS.stats, AUTH).then(unwrap);
    return {
      ...library,
      courses: server.courses,
      publishedCourses: server.publishedCourses,
      videos: server.videos,
      learners: server.learners,
    };
  },

  /** Visitors on the website in the last 90 seconds. */
  liveUsers: (): Promise<number> =>
    api
      .get<ApiResponse<{ liveUsers: number }>>(ENDPOINTS.liveUsers, AUTH)
      .then((res) => res.data.liveUsers),

  activity: (limit = 8): Promise<AdminActivity[]> =>
    api
      .get<ApiResponse<AdminActivity[]>>(ENDPOINTS.activity, { ...AUTH, query: { limit } })
      .then(unwrap),
};
