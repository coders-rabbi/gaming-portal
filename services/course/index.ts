/** Published video courses. Server side: kiduland-server module course. */
import { ApiError, apiClient } from "../apiClient";
import type { CourseSummary, PublicCourse } from "@/types/course";

/** Newest first. Pages show a change within a minute. */
export const getPublishedCourses = async (): Promise<CourseSummary[]> => {
  return apiClient<CourseSummary[]>("/courses", { method: "GET", next: { revalidate: 60 } });
};

/** Null when there is no published course at this address. */
export const getPublishedCourse = async (slug: string): Promise<PublicCourse | null> => {
  try {
    return await apiClient<PublicCourse>(`/courses/${encodeURIComponent(slug)}`, {
      method: "GET",
      next: { revalidate: 60 },
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};
