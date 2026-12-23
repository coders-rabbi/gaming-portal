import type { ApiResponse, AuthTokens } from "@/types/auth";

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
