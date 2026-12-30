/** Video courses. Server side: kiduland-server module admin-course. */
import { apiClient, apiClientRaw, putFile } from "../apiClient";
import type { Course, CourseLesson, CourseUploadPayload } from "@/types/admin";

/** Newest first, each with its lessons in order. */
export const getAllCourses = async (): Promise<Course[]> => {
  return apiClient<Course[]>("/admin/courses", { method: "GET", auth: "admin" });
};

/**
 * Saves the course as a draft, uploads the video as its first lesson, then
 * publishes it if asked. So a course is never public without its video, and a
 * failed upload leaves nothing behind.
 *
 * On the live server the video goes from the browser straight to the storage
 * bucket; a server that keeps files on its own disk gets it with the lesson.
 */
export const createCourse = async (
  { thumbnail, video, durationSeconds, status, tags, ...text }: CourseUploadPayload,
  onProgress?: (fraction: number) => void,
): Promise<Course> => {
  const form = new FormData();
  for (const [key, value] of Object.entries(text)) form.append(key, value);
  form.append("tags", JSON.stringify(tags));
  form.append("thumbnail", thumbnail);
  const course = await apiClient<Course>("/admin/courses", {
    method: "POST",
    auth: "admin",
    body: form,
  });
  const url = `/admin/courses/${course.id}`;

  let lesson: CourseLesson;
  try {
    const direct = await apiClient<{ uploadUrl: string; videoKey: string } | undefined>(
      `${url}/lessons/upload-url`,
      {
        method: "POST",
        auth: "admin",
        body: JSON.stringify({ contentType: video.type, size: video.size }),
      },
    );
    const details = { title: text.title, durationSeconds };
    if (direct) {
      await putFile(direct.uploadUrl, video, onProgress);
      lesson = await apiClient<CourseLesson>(`${url}/lessons`, {
        method: "POST",
        auth: "admin",
        body: JSON.stringify({
          ...details,
          videoKey: direct.videoKey,
          fileName: video.name.slice(-191),
        }),
      });
    } else {
      const lessonForm = new FormData();
      lessonForm.append("title", details.title);
      if (durationSeconds) lessonForm.append("durationSeconds", String(durationSeconds));
      lessonForm.append("video", video);
      lesson = await apiClient<CourseLesson>(`${url}/lessons`, {
        method: "POST",
        auth: "admin",
        body: lessonForm,
        onUploadProgress: onProgress,
      });
    }
  } catch (err) {
    await apiClientRaw(url, { method: "DELETE", auth: "admin" }).catch(() => undefined);
    throw err;
  }

  const draft = { ...course, lessons: [lesson] };
  if (status === "draft") return draft;
  // The video is safely stored: if only publishing fails, keep the draft
  return apiClient<Course>(url, {
    method: "PATCH",
    auth: "admin",
    body: JSON.stringify({ status }),
  }).catch(() => draft);
};
