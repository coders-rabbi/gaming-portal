/** Game uploads. Server side: kiduland-server module admin-game. */
import { apiClient } from "../apiClient";
import type { GameUploadPayload, UploadedGame } from "@/types/admin";

/**
 * multipart/form-data:
 *   categorySlug, newCategoryName?, slug,
 *   meta      JSON text of game.json,
 *   thumbnail image file (optional),
 *   zip       one .zip with index.html at its root, OR
 *   files     every file of the game folder; each file's name is its path in the folder.
 */
export const uploadGame = async (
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

  return apiClient<UploadedGame>("/admin/games", {
    method: "POST",
    auth: "admin",
    body: form,
    onUploadProgress: onProgress,
  });
};
