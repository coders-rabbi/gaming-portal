"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ExternalLink, FileArchive, FolderOpen, Gamepad2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLibrary } from '@/components/library/LibraryProvider';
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
import { formatBytes, slugify } from '@/lib/admin/format';
import { adminGameService } from '@/services/admin-content';
import type { GameMeta, GameSource, UploadedGame } from '@/types/admin';

const NEW_CATEGORY = '__new__';
const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml';
/** Largest game upload the form accepts. Keep in step with the server's limit. */
const MAX_GAME_BYTES = 200 * 1024 ** 2;

type SourceKind = GameSource['kind'];
type Errors = Partial<Record<'source' | 'title' | 'slug' | 'description' | 'howToPlay' | 'category', string>>;

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitTags(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
}

/** Folder pick -> files with paths relative to the game folder (its top folder removed). */
function folderFiles(files: File[]): { file: File; path: string }[] {
  return files.map((file) => {
    const rel = file.webkitRelativePath || file.name;
    return { file, path: rel.includes('/') ? rel.slice(rel.indexOf('/') + 1) : rel };
  });
}

export function GameUploadScreen() {
  const router = useRouter();
  const { categories, games } = useLibrary();

  const [kind, setKind] = useState<SourceKind>('zip');
  const [zip, setZip] = useState<File | null>(null);
  const [folder, setFolder] = useState<{ file: File; path: string }[]>([]);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [orientation, setOrientation] = useState<'' | 'landscape' | 'portrait'>('');
  const [howToPlay, setHowToPlay] = useState('');
  const [tags, setTags] = useState('');
  const [category, setCategory] = useState(categories[0]?.slug ?? NEW_CATEGORY);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [thumbnail, pickThumbnail] = usePickedFile();
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [uploaded, setUploaded] = useState<UploadedGame | null>(null);

  const finalSlug = slugTouched ? slug : slugify(title);
  const categorySlug = category === NEW_CATEGORY ? slugify(newCategoryName) : category;

  const meta: GameMeta = useMemo(
    () => ({
      title: title.trim(),
      description: description.trim(),
      ...(orientation ? { orientation } : {}),
      howToPlay: splitLines(howToPlay),
      tags: splitTags(tags),
    }),
    [title, description, orientation, howToPlay, tags],
  );

  const folderSize = folder.reduce((sum, f) => sum + f.file.size, 0);
  const folderHasIndex = folder.some((f) => f.path.toLowerCase() === 'index.html');

  const clearError = (key: keyof Errors) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const chooseFolder = async (files: File[]) => {
    const picked = folderFiles(files);
    setFolder(picked);
    clearError('source');
    // A game.json inside the folder fills the form
    const json = picked.find((f) => f.path.toLowerCase() === 'game.json');
    if (!json) return;
    try {
      const data = JSON.parse(await json.file.text());
      if (typeof data.title === 'string') setTitle(data.title);
      if (typeof data.description === 'string') setDescription(data.description);
      if (data.orientation === 'portrait' || data.orientation === 'landscape') setOrientation(data.orientation);
      if (Array.isArray(data.howToPlay)) setHowToPlay(data.howToPlay.filter((s: unknown) => typeof s === 'string').join('\n'));
      if (Array.isArray(data.tags)) setTags(data.tags.filter((s: unknown) => typeof s === 'string').join(', '));
      const top = files[0]?.webkitRelativePath.split('/')[0];
      if (top && !slugTouched) {
        setSlug(slugify(top));
        setSlugTouched(true);
      }
    } catch {
      // Not valid JSON: the admin fills the form by hand
    }
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (kind === 'zip' && !zip) next.source = 'Choose the game’s .zip file.';
    if (kind === 'files' && folder.length === 0) next.source = 'Choose the game folder.';
    if (kind === 'files' && folder.length > 0 && !folderHasIndex) next.source = 'The folder needs an index.html at its top level.';
    const size = kind === 'zip' ? (zip?.size ?? 0) : folderSize;
    if (size > MAX_GAME_BYTES) next.source = `The game is ${formatBytes(size)}; the limit is ${formatBytes(MAX_GAME_BYTES)}.`;
    if (meta.title.length < 2) next.title = 'Enter the game’s title.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(finalSlug)) next.slug = 'Use lowercase letters, numbers and dashes.';
    else if (games.some((g) => g.categorySlug === categorySlug && g.slug === finalSlug)) {
      next.slug = 'A game with this folder name is already in that category.';
    }
    if (meta.description.length < 10) next.description = 'Describe the game in a sentence.';
    if (meta.howToPlay.length === 0) next.howToPlay = 'Add at least one step.';
    if (category === NEW_CATEGORY && !categorySlug) next.category = 'Name the new category.';
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`game-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const source: GameSource = kind === 'zip' ? { kind: 'zip', file: zip as File } : { kind: 'files', files: folder };

    setServerError('');
    setProgress(0);
    try {
      const result = await adminGameService.upload(
        {
          categorySlug,
          newCategoryName: category === NEW_CATEGORY ? newCategoryName.trim() : undefined,
          slug: finalSlug,
          meta,
          source,
          thumbnail: thumbnail?.file,
        },
        setProgress,
      );
      setUploaded(result);
      // Reload the game library the server-rendered layout passes down
      router.refresh();
    } catch (err) {
      setServerError(errorText(err));
    } finally {
      setProgress(null);
    }
  };

  const reset = () => {
    setUploaded(null);
    setZip(null);
    setFolder([]);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setOrientation('');
    setHowToPlay('');
    setTags('');
    pickThumbnail(null);
    setErrors({});
  };

  if (uploaded) {
    return (
      <>
        <AdminPageHeader title="Add game" />
        <Panel className="mx-auto max-w-2xl text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-kl-lime" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-xl font-bold text-ink">
            {meta.title} is uploaded
          </h2>
          <p className="mt-2 text-sm text-subtle">
            It is now in the game library at{' '}
            <code className="text-ink">
              /games/{uploaded.categorySlug}/{uploaded.slug}
            </code>
            .
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              href={`/games/${uploaded.categorySlug}/${uploaded.slug}`}
              target="_blank"
              className={`${primaryButtonClass} inline-flex items-center justify-center gap-2 text-sm`}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Play it
            </Link>
            <Button type="button" variant="outline" onClick={reset} className={secondaryButtonClass}>
              Add another game
            </Button>
            <Link
              href="/admin/game"
              className="inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-link hover:underline"
            >
              Back to games
            </Link>
          </div>
        </Panel>
      </>
    );
  }

  const uploading = progress !== null;

  return (
    <>
      <AdminPageHeader
        title="Add game"
        description="Add the game's files, fill in the details and pick a category."
        actions={
          <Link href="/admin/game" className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-link hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to games
          </Link>
        }
      />

      <form onSubmit={handleSubmit} noValidate className="max-w-3xl space-y-6">
          <Panel title="1. Game files">
            <div role="radiogroup" aria-label="How to add the files" className="mb-4 grid grid-cols-2 gap-2">
              {(
                [
                  ['zip', FileArchive, 'ZIP file', 'index.html at the top of the zip'],
                  ['files', FolderOpen, 'Folder', 'Pick the game folder'],
                ] as const
              ).map(([value, Icon, label, text]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={kind === value}
                  onClick={() => {
                    setKind(value);
                    clearError('source');
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-sky ${
                    kind === value ? 'border-kl-violet bg-kl-violet/10' : 'border-line-strong hover:bg-white/[0.03]'
                  }`}
                >
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${kind === value ? 'text-kl-violet' : 'text-subtle'}`} aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-bold text-ink">{label}</span>
                    <span className="block text-xs text-subtle">{text}</span>
                  </span>
                </button>
              ))}
            </div>

            {kind === 'zip' ? (
              zip ? (
                <SelectedFile icon={FileArchive} name={zip.name} detail={formatBytes(zip.size)} onClear={() => setZip(null)} />
              ) : (
                <FileDrop
                  id="game-source"
                  accept=".zip,application/zip,application/x-zip-compressed"
                  title="Drop the .zip here or click to choose"
                  hint={`Up to ${formatBytes(MAX_GAME_BYTES)}`}
                  invalid={Boolean(errors.source)}
                  onFiles={([file]) => {
                    setZip(file);
                    clearError('source');
                  }}
                />
              )
            ) : folder.length ? (
              <SelectedFile
                icon={FolderOpen}
                name={`${folder.length} files`}
                detail={`${formatBytes(folderSize)} · ${folderHasIndex ? 'index.html found' : 'no index.html at the top'}`}
                warn={!folderHasIndex}
                onClear={() => setFolder([])}
              />
            ) : (
              <FileDrop
                id="game-source"
                directory
                title="Click to choose the game folder"
                hint="A game.json inside fills in the form for you"
                invalid={Boolean(errors.source)}
                onFiles={chooseFolder}
              />
            )}
            {errors.source && <p className="mt-2 text-xs font-medium text-danger">{errors.source}</p>}
          </Panel>

          <Panel title="2. Details" description="Shown on the game’s page.">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title" htmlFor="game-title" error={errors.title}>
                  <Input
                    id="game-title"
                    placeholder="e.g. Word Puzzle"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      clearError('title');
                    }}
                    aria-invalid={Boolean(errors.title)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Folder name" htmlFor="game-slug" error={errors.slug} hint="Part of the game’s web address">
                  <Input
                    id="game-slug"
                    placeholder="word-puzzle"
                    value={finalSlug}
                    onChange={(e) => {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                      setSlugTouched(true);
                      clearError('slug');
                    }}
                    aria-invalid={Boolean(errors.slug)}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
              </div>
              <Field label="Description" htmlFor="game-description" error={errors.description}>
                <textarea
                  id="game-description"
                  placeholder="What is the game about?"
                  rows={3}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearError('description');
                  }}
                  aria-invalid={Boolean(errors.description)}
                  className={textareaClass}
                />
              </Field>
              <Field label="How to play" htmlFor="game-howToPlay" error={errors.howToPlay} hint="One step per line">
                <textarea
                  id="game-howToPlay"
                  placeholder={'Tap a letter\nMake a word'}
                  rows={4}
                  value={howToPlay}
                  onChange={(e) => {
                    setHowToPlay(e.target.value);
                    clearError('howToPlay');
                  }}
                  aria-invalid={Boolean(errors.howToPlay)}
                  className={textareaClass}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Screen orientation" htmlFor="game-orientation">
                  <select
                    id="game-orientation"
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as typeof orientation)}
                    className={selectClass}
                  >
                    <option value="">Any (fits the screen)</option>
                    <option value="landscape">Landscape</option>
                    <option value="portrait">Portrait</option>
                  </select>
                </Field>
                <Field label="Tags" htmlFor="game-tags" hint="Separate with commas" optional>
                  <Input id="game-tags" placeholder="puzzle, word, spelling" value={tags} onChange={(e) => setTags(e.target.value)} className={inputClass} />
                </Field>
              </div>
              {meta.tags.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                  {meta.tags.map((tag) => (
                    <li key={tag} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-subtle">
                      #{tag}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>

          <Panel title="3. Category and thumbnail">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-4">
                <Field label="Category" htmlFor="game-category">
                  <select
                    id="game-category"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      clearError('category');
                    }}
                    className={selectClass}
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.games.length})
                      </option>
                    ))}
                    <option value={NEW_CATEGORY}>+ New category</option>
                  </select>
                </Field>
                {category === NEW_CATEGORY && (
                  <Field
                    label="New category name"
                    htmlFor="game-newCategory"
                    error={errors.category}
                    hint={categorySlug ? `Folder: public/games/${categorySlug}/` : undefined}
                  >
                    <Input
                      id="game-newCategory"
                      placeholder="e.g. Puzzle"
                      value={newCategoryName}
                      onChange={(e) => {
                        setNewCategoryName(e.target.value);
                        clearError('category');
                      }}
                      aria-invalid={Boolean(errors.category)}
                      className={inputClass}
                    />
                  </Field>
                )}
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-ink">
                  Thumbnail <span className="text-xs font-medium text-subtle">(optional)</span>
                </p>
                {thumbnail ? (
                  <div className="relative overflow-hidden rounded-2xl border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob URL) */}
                    <img src={thumbnail.url} alt="Thumbnail preview" className="aspect-[4/3] w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => pickThumbnail(null)}
                      className="absolute right-2 top-2 rounded-lg bg-black/60 px-2 py-1 text-xs font-semibold text-white hover:bg-black/80"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <FileDrop
                    accept={IMAGE_ACCEPT}
                    title="Drop a thumbnail"
                    hint="Or leave a thumbnail.png in the game folder"
                    onFiles={([file]) => pickThumbnail(file)}
                  />
                )}
              </div>
            </div>
          </Panel>

          <div className="space-y-3">
            {uploading && <ProgressBar value={progress} label="Uploading game" />}
            <FormError message={serverError} />
            <Button type="submit" disabled={uploading} className={`${primaryButtonClass} w-full gap-2 sm:w-auto`}>
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              {uploading ? 'Adding...' : 'Add game'}
            </Button>
          </div>
      </form>
    </>
  );
}

function SelectedFile({
  icon: Icon,
  name,
  detail,
  warn = false,
  onClear,
}: {
  icon: React.ComponentType<{ className?: string }>;
  name: string;
  detail: string;
  warn?: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line-strong bg-page/40 p-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-kl-violet/15 text-kl-violet">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">{name}</p>
        <p className={`truncate text-xs ${warn ? 'text-danger' : 'text-subtle'}`}>{detail}</p>
      </div>
      <button
        type="button"
        onClick={onClear}
        aria-label="Remove the chosen files"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-subtle hover:bg-white/[0.06] hover:text-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
