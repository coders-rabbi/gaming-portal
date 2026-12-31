/** The video id in a YouTube link (watch, youtu.be, embed, shorts), or null. */
export const youtubeId = (link: string): string | null =>
  /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(
    link.trim(),
  )?.[1] ?? null;
