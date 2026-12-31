/** Video courses. Server side: kiduland-server module admin-course. */
import { apiClient, apiClientRaw, putFile } from "../apiClient";
import type { Course, CourseLesson, CourseUploadPayload } from "@/types/admin";

/** Where the server says the video should be sent: the bucket or YouTube. */
type DirectUpload = { uploadUrl: string; videoKey: string } | { uploadUrl: string; provider: "youtube" };

/** Newest first, each with its lessons in order. */
export const getAllCourses = async (): Promise<Course[]> => {
  return apiClient<Course[]>("/admin/courses", { method: "GET", auth: "admin" });
};

/**
 * Saves the course as a draft, uploads the video as its first lesson, then
 * publishes it if asked. So a course is never public without its video, and a
 * failed upload leaves nothing behind.
 *
 * The video goes from the browser straight to YouTube (or the storage bucket); a
 * server that keeps files on its own disk gets it with the lesson. A video that
 * is already on the YouTube channel is only linked.
 */
export const createCourse = async (
  { thumbnail, video, youtubeId, durationSeconds, status, tags, ...text }: CourseUploadPayload,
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

  const details = { title: text.title, durationSeconds };
  const saveLesson = (body: FormData | object) =>
    apiClient<CourseLesson>(`${url}/lessons`, {
      method: "POST",
      auth: "admin",
      body: body instanceof FormData ? body : JSON.stringify(body),
      onUploadProgress: body instanceof FormData ? onProgress : undefined,
    });

  const uploadVideo = async (file: File) => {
    const direct = await apiClient<DirectUpload | undefined>(`${url}/lessons/upload-url`, {
      method: "POST",
      auth: "admin",
      body: JSON.stringify({ title: text.title, contentType: file.type, size: file.size }),
    });
    const fileName = file.name.slice(-191);
    if (!direct) {
      const lessonForm = new FormData();
      lessonForm.append("title", details.title);
      if (durationSeconds) lessonForm.append("durationSeconds", String(durationSeconds));
      lessonForm.append("video", file);
      return saveLesson(lessonForm);
    }
    const res = await putFile(direct.uploadUrl, file, onProgress);
    if ("videoKey" in direct) return saveLesson({ ...details, videoKey: direct.videoKey, fileName });
    // YouTube answers the upload with the new video's id
    const { id } = (await res.json()) as { id: string };
    return saveLesson({ ...details, youtubeId: id, fileName, fileSize: file.size });
  };

  let lesson: CourseLesson;
  try {
    if (youtubeId) lesson = await saveLesson({ ...details, youtubeId });
    else if (video) lesson = await uploadVideo(video);
    else throw new Error("Choose the course video.");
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
