/** Admin overview numbers. Server side: kiduland-server module admin-dashboard. */
import { apiClient } from "../apiClient";
import type { AdminActivity, AdminStats } from "@/types/admin";

interface ServerStats {
  courses: number;
  publishedCourses: number;
  videos: number;
  learners: number;
  uploadedGames: number;
}

/** Game numbers come from the library this site serves (uploads land in it too). */
export const getAdminStats = async (library: {
  games: number;
  categories: number;
}): Promise<AdminStats> => {
  const server = await apiClient<ServerStats>("/admin/stats", { method: "GET", auth: "admin" });
  return {
    ...library,
    courses: server.courses,
    publishedCourses: server.publishedCourses,
    videos: server.videos,
    learners: server.learners,
  };
};

/** Visitors on the website in the last 90 seconds. */
export const getLiveUsers = async (): Promise<number> => {
  const data = await apiClient<{ liveUsers: number }>("/admin/live-users", {
    method: "GET",
    auth: "admin",
  });
  return data.liveUsers;
};

export const getAdminActivity = async (limit = 8): Promise<AdminActivity[]> => {
  return apiClient<AdminActivity[]>(`/admin/activity?limit=${limit}`, {
    method: "GET",
    auth: "admin",
  });
};
