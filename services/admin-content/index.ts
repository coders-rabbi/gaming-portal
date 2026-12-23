/**
 * The admin dashboard numbers and game uploads.
 * Server side: kiduland-server modules admin-dashboard, admin-game.
 */
import { api } from "@/lib/api/client";
import type { ApiResponse } from "@/types/auth";
import type {
  AdminActivity,
  AdminStats,
  GameUploadPayload,
  UploadedGame,
} from "@/types/admin";

/** Endpoints (relative to NEXT_PUBLIC_API_URL). All need an admin token. */
export const ENDPOINTS = {
  stats: "/admin/stats",
  activity: "/admin/activity",
  liveUsers: "/admin/live-users",
  games: "/admin/games",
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
