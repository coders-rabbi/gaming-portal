'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clapperboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AdminPageHeader,
  Field,
  FileDrop,
  FormError,
  Panel,
  ProgressBar,
  errorText,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
  selectClass,
  textareaClass,
  usePickedFile,
} from '@/components/admin/ui';
import { COURSE_AGE_GROUPS, COURSE_CATEGORIES, COURSE_LANGUAGES, COURSE_TYPES } from '@/lib/admin/courseOptions';
import { formatBytes, formatDuration, slugify } from '@/lib/admin/format';
import { ApiError } from '@/services/apiClient';
import { YouTubePlayer } from '@/components/courses/YouTubePlayer';
import { youtubeId } from '@/lib/youtube';
import { SITE_CONFIG, SITE_URL, clip } from '@/lib/seo';
import { createCourse } from '@/services/admin-course';
import type { Course, CourseStatus } from '@/types/admin';

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
/** No SVG: Google and social networks do not show SVG thumbnails. */
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Keep in step with the server's limit (kiduland-server mediaUpload.ts). */
const MAX_VIDEO_BYTES = 2000 * 1024 ** 2;
/** The thumbnail goes through the API, and Vercel refuses requests over 4.5 MB. */
const MAX_IMAGE_BYTES = 4 * 1024 ** 2;
/** Search results cut longer text. */
const SEO_TITLE_MAX = 60;
const SEO_TEXT_MAX = 160;
const MIN_THUMBNAIL_WIDTH = 1200;

const EMPTY = {
  title: '',
  shortDescription: '',
  about: '',
  category: '',
  ageGroup: '',
  type: '',
  language: '',
  tags: '',
  slug: '',
  seoTitle: '',
  seoDescription: '',
};
type Values = typeof EMPTY;
/** Listed in the order the fields appear, so the first error gets the focus. */
type ErrorKey = 'video' | 'thumbnail' | 'title' | 'shortDescription' | 'category' | 'ageGroup' | 'type' | 'language' | 'slug';
type Errors = Partial<Record<ErrorKey, string>>;

export function CourseUploadScreen() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [status, setStatus] = useState<CourseStatus>('draft');
  const [video, pickVideo] = usePickedFile();
  const [duration, setDuration] = useState<number>();
  const [unplayable, setUnplayable] = useState(false);
  const [link, setLink] = useState('');
  const [thumbnail, pickThumbnail] = usePickedFile();
  const [thumbnailWidth, setThumbnailWidth] = useState<number>();
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [added, setAdded] = useState<Course | null>(null);

  const linkId = youtubeId(link);
  const title = values.title.trim();
  const shortDescription = values.shortDescription.trim();
  const slug = slugTouched ? values.slug : slugify(values.title);
  const tags = Array.from(new Set(values.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)));
  const searchTitle = SITE_CONFIG.titleTemplate.replace('%s', values.seoTitle.trim() || title || 'Course title');
  const searchText = values.seoDescription.trim() || shortDescription;

  const setError = (key: ErrorKey, message?: string) => setErrors((prev) => ({ ...prev, [key]: message }));

  /** Props shared by every text box, textarea and select. */
  const bind = (key: keyof Values) => ({
    id: `course-${key}`,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { value } = e.target;
      setValues((prev) => ({ ...prev, [key]: value }));
      if (key in errors) setError(key as ErrorKey);
      if (key === 'title' && !slugTouched) setError('slug');
    },
    'aria-invalid': Boolean(errors[key as ErrorKey]),
  });

  const chooseVideo = (file: File) => {
    if (!VIDEO_TYPES.includes(file.type)) return setError('video', 'Choose an MP4, WebM or MOV video.');
    if (file.size > MAX_VIDEO_BYTES) {
      return setError('video', `The video is ${formatBytes(file.size)}; the limit is ${formatBytes(MAX_VIDEO_BYTES)}.`);
    }
    setDuration(undefined);
    setUnplayable(false);
    pickVideo(file);
    setError('video');
  };

  const chooseThumbnail = (file: File) => {
    if (!IMAGE_TYPES.includes(file.type)) return setError('thumbnail', 'Choose a JPG, PNG or WebP picture.');
    if (file.size > MAX_IMAGE_BYTES) {
      return setError('thumbnail', `The picture is ${formatBytes(file.size)}; the limit is ${formatBytes(MAX_IMAGE_BYTES)}.`);
    }
    setThumbnailWidth(undefined);
    pickThumbnail(file);
    setError('thumbnail');
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (link.trim() && !linkId) next.video = 'This is not a YouTube video link.';
    else if (!video && !linkId) next.video = 'Choose the course video or paste its YouTube link.';
    if (!thumbnail) next.thumbnail = 'Add a thumbnail. Google needs one to show the video in search.';
    if (title.length < 3) next.title = 'Enter the course title.';
    if (shortDescription.length < 20) next.shortDescription = 'Describe the course in at least 20 characters.';
    if (!values.category) next.category = 'Pick a category.';
    if (!values.ageGroup) next.ageGroup = 'Pick an age group.';
    if (!values.type) next.type = 'Pick a type.';
    if (!values.language) next.language = 'Pick a language.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      next.slug = 'Write the address in English letters, numbers and dashes, e.g. solar-system-story.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`course-${first}`)?.focus();
      return;
    }
    if ((!video && !linkId) || !thumbnail) return;

    setServerError('');
    setProgress(0);
    try {
      const course = await createCourse(
        {
          title,
          slug,
          shortDescription,
          about: values.about.trim(),
          category: values.category,
          ageGroup: values.ageGroup,
          type: values.type,
          language: values.language,
          tags,
          seoTitle: values.seoTitle.trim(),
          seoDescription: values.seoDescription.trim(),
          status,
          thumbnail: thumbnail.file,
          video: video?.file,
          youtubeId: linkId ?? undefined,
          // Some recordings report an endless length
          durationSeconds: duration && Number.isFinite(duration) ? Math.round(duration) : undefined,
        },
        setProgress,
      );
      setAdded(course);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError('slug', err.message);
        document.getElementById('course-slug')?.focus();
      } else {
        setServerError(errorText(err));
      }
    } finally {
      setProgress(null);
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setSlugTouched(false);
    setStatus('draft');
    pickVideo(null);
    setLink('');
    pickThumbnail(null);
    setDuration(undefined);
    setUnplayable(false);
    setErrors({});
    setServerError('');
    setAdded(null);
  };

  if (added) {
    return (
      <>
        <AdminPageHeader title="Add course" />
        <Panel className="mx-auto max-w-2xl text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-kl-lime" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-xl font-bold text-ink">{added.title} is saved</h2>
          {youtubeId(added.lessons[0]?.videoUrl ?? '') && (
            <div className="mt-4">
              <YouTubePlayer videoId={youtubeId(added.lessons[0].videoUrl)!} title={added.title} />
            </div>
          )}
          <p className="mt-2 text-sm text-subtle">
            {added.status === 'published'
              ? 'The course is published.'
              : status === 'published'
                ? 'The video is uploaded, but publishing failed, so the course is a draft.'
                : 'The course is a draft.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              href="/admin/course"
              className={`${primaryButtonClass} inline-flex items-center justify-center text-sm`}
            >
              See the table
            </Link>
            <Button type="button" variant="outline" onClick={reset} className={secondaryButtonClass}>
              Add another course
            </Button>
          </div>
        </Panel>
      </>
    );
  }

  const uploading = progress !== null;

  return (
    <>
      <AdminPageHeader
        title="Add course"
        description="Upload the video, fill in the details and check how it looks in Google."
        actions={
          <Link
            href="/admin/course"
            className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-link hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to courses
          </Link>
        }
      />

      <form onSubmit={handleSubmit} noValidate className="max-w-3xl space-y-6">
        <Panel title="1. Video and thumbnail">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-ink">Video</p>
              {video ? (
                <>
                  <MediaFrame onRemove={() => pickVideo(null)} removeLabel="Remove video">
                    <video
                      src={video.url}
                      controls
                      preload="metadata"
                      onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                      onError={() => setUnplayable(true)}
                      className="aspect-video w-full bg-black"
                    />
                  </MediaFrame>
                  <p className="truncate text-xs text-subtle">
                    {formatDuration(duration)} · {formatBytes(video.file.size)} · {video.file.name}
                  </p>
                  {unplayable && (
                    <p role="status" className="text-xs font-medium text-kl-yellow">
                      This browser cannot play the video. MP4 (H.264) works on every device.
                    </p>
                  )}
                </>
              ) : linkId ? (
                <YouTubePlayer videoId={linkId} title="YouTube video preview" />
              ) : (
                <FileDrop
                  id="course-video"
                  accept={VIDEO_TYPES.join(',')}
                  title="Drop the video or click to choose"
                  hint={`MP4, WebM or MOV, up to ${formatBytes(MAX_VIDEO_BYTES)}`}
                  invalid={Boolean(errors.video)}
                  onFiles={([file]) => chooseVideo(file)}
                />
              )}
              {!video && (
                <Input
                  aria-label="YouTube video link"
                  value={link}
                  onChange={(e) => {
                    setLink(e.target.value);
                    setError('video');
                  }}
                  placeholder="Or paste an unlisted YouTube link"
                  className={inputClass}
                />
              )}
              {errors.video && <p className="text-xs font-medium text-danger">{errors.video}</p>}
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-ink">Thumbnail</p>
              {thumbnail ? (
                <>
                  <MediaFrame onRemove={() => pickThumbnail(null)} removeLabel="Remove thumbnail">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob URL) */}
                    <img
                      src={thumbnail.url}
                      alt="Thumbnail preview"
                      onLoad={(e) => setThumbnailWidth(e.currentTarget.naturalWidth)}
                      className="aspect-video w-full object-cover"
                    />
                  </MediaFrame>
                  {thumbnailWidth !== undefined && thumbnailWidth < MIN_THUMBNAIL_WIDTH && (
                    <p role="status" className="text-xs font-medium text-kl-yellow">
                      Only {thumbnailWidth} px wide. Use {MIN_THUMBNAIL_WIDTH} px or more for sharp search and share
                      pictures.
                    </p>
                  )}
                </>
              ) : (
                <FileDrop
                  id="course-thumbnail"
                  accept={IMAGE_TYPES.join(',')}
                  title="Drop a thumbnail"
                  hint="JPG, PNG or WebP, 1280 × 720"
                  invalid={Boolean(errors.thumbnail)}
                  onFiles={([file]) => chooseThumbnail(file)}
                />
              )}
              {errors.thumbnail && <p className="text-xs font-medium text-danger">{errors.thumbnail}</p>}
            </div>
          </div>
        </Panel>

        <Panel title="2. Course details">
          <div className="space-y-4">
            <Field label="Course title" htmlFor="course-title" error={errors.title}>
              <Input {...bind('title')} maxLength={100} placeholder="e.g. Fractions Made Easy" className={inputClass} />
            </Field>
            <Field
              label="Short description"
              htmlFor="course-shortDescription"
              error={errors.shortDescription}
              hint={`${values.shortDescription.length} / ${SEO_TEXT_MAX} characters. Shown on the course card and in Google.`}
            >
              <textarea
                {...bind('shortDescription')}
                rows={2}
                maxLength={SEO_TEXT_MAX}
                placeholder="What will the child learn?"
                className={textareaClass}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Category" options={COURSE_CATEGORIES} error={errors.category} {...bind('category')} />
              <SelectField
                label="Age"
                options={COURSE_AGE_GROUPS}
                format={(age) => `${age.replace('-', '–')} years`}
                error={errors.ageGroup}
                {...bind('ageGroup')}
              />
              <SelectField label="Type" options={COURSE_TYPES} error={errors.type} {...bind('type')} />
              <SelectField label="Language" options={COURSE_LANGUAGES} error={errors.language} {...bind('language')} />
            </div>
            <Field
              label="About this course"
              htmlFor="course-about"
              hint="Longer text for the course page. It gives Google more to match searches with."
              optional
            >
              <textarea
                {...bind('about')}
                rows={5}
                maxLength={10000}
                placeholder="Topics covered, what to prepare, who it is for..."
                className={textareaClass}
              />
            </Field>
            <Field label="Tags" htmlFor="course-tags" hint="Separate with commas" optional>
              <Input {...bind('tags')} placeholder="fractions, math, class 4" className={inputClass} />
            </Field>
          </div>
        </Panel>

        <Panel title="3. Search (SEO)" description="Filled in from the details above. Change it only if you want to.">
          <div className="space-y-4">
            <Field
              label="Web address"
              htmlFor="course-slug"
              error={errors.slug}
              hint="Short English words work best. Do not change it after publishing."
            >
              <Input
                {...bind('slug')}
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setValues((prev) => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }));
                  setError('slug');
                }}
                placeholder="fractions-made-easy"
                className={`${inputClass} font-mono`}
              />
            </Field>
            <Field
              label="Search title"
              htmlFor="course-seoTitle"
              hint={`${searchTitle.length} / ${SEO_TITLE_MAX} characters with the site name${
                searchTitle.length > SEO_TITLE_MAX ? '. Google may cut it.' : ''
              }`}
              optional
            >
              <Input {...bind('seoTitle')} maxLength={100} placeholder={title || 'Same as the course title'} className={inputClass} />
            </Field>
            <Field
              label="Search description"
              htmlFor="course-seoDescription"
              hint={`${searchText.length} / ${SEO_TEXT_MAX} characters`}
              optional
            >
              <textarea
                {...bind('seoDescription')}
                rows={2}
                maxLength={SEO_TEXT_MAX}
                placeholder={shortDescription || 'Same as the short description'}
                className={textareaClass}
              />
            </Field>

            <div>
              <p className="text-sm font-semibold text-ink">Google preview</p>
              <div className="mt-1.5 rounded-2xl border border-line bg-page/60 p-4">
                <p className="truncate text-xs text-subtle">
                  {new URL(SITE_URL).host} › courses › {slug || 'web-address'}
                </p>
                <p className="mt-1 line-clamp-1 text-lg text-link">{clip(searchTitle, SEO_TITLE_MAX)}</p>
                <p className="mt-0.5 line-clamp-2 text-sm text-subtle">
                  {searchText || 'The short description appears here.'}
                </p>
              </div>
            </div>
          </div>
        </Panel>

        {progress !== null && (
          <ProgressBar value={progress} label={progress < 1 && !linkId ? 'Uploading video' : 'Saving course'} />
        )}
        <FormError message={serverError} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56">
            <Field label="Status" htmlFor="course-status">
              <select
                id="course-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as CourseStatus)}
                className={selectClass}
              >
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published</option>
              </select>
            </Field>
          </div>
          <Button type="submit" disabled={uploading} className={`${primaryButtonClass} gap-2`}>
            <Clapperboard className="h-4 w-4" aria-hidden="true" />
            {uploading ? 'Adding...' : 'Add course'}
          </Button>
        </div>
      </form>
    </>
  );
}

function SelectField({
  label,
  options,
  format,
  error,
  id,
  ...props
}: {
  label: string;
  options: string[];
  format?: (option: string) => string;
  error?: string;
  id: string;
} & React.ComponentProps<'select'>) {
  return (
    <Field label={label} htmlFor={id} error={error}>
      <select id={id} {...props} className={selectClass}>
        <option value="" disabled>
          Choose...
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {format ? format(option) : option}
          </option>
        ))}
      </select>
    </Field>
  );
}

function MediaFrame({
  onRemove,
  removeLabel,
  children,
}: {
  onRemove: () => void;
  removeLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      {children}
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="absolute right-2 top-2 rounded-lg bg-black/60 px-2 py-1 text-xs font-semibold text-white hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky"
      >
        Remove
      </button>
    </div>
  );
}
