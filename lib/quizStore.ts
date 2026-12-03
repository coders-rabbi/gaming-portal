import { useSyncExternalStore } from 'react';
import type { QuizTopicId } from '@/data/dailyQuiz';

export interface QuizProgress {
  day: string;
  /** Chosen option index for each answered question, in order. */
  answers: Record<QuizTopicId, number[]>;
  seconds: number;
}

const STORAGE_KEY = 'brightplay_quiz_v1';

export const emptyProgress = (day: string): QuizProgress => ({
  day,
  answers: { science: [], math: [], knowledge: [] },
  seconds: 0,
});

let cache: QuizProgress | null | undefined;
const listeners = new Set<() => void>();

function read(): QuizProgress | null {
  if (cache !== undefined) return cache;
  cache = null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    const valid =
      typeof parsed?.day === 'string' &&
      Number.isFinite(parsed.seconds) &&
      ['science', 'math', 'knowledge'].every((id) => Array.isArray(parsed.answers?.[id]));
    if (valid) cache = parsed;
  } catch {
    // Ignore unreadable storage
  }
  return cache ?? null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function recordAnswer(day: string, topic: QuizTopicId, option: number, seconds: number) {
  const stored = read();
  const prev = stored?.day === day ? stored : emptyProgress(day);
  cache = {
    day,
    answers: { ...prev.answers, [topic]: [...prev.answers[topic], option] },
    seconds: prev.seconds + seconds,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Progress still lasts until the page closes
  }
  listeners.forEach((listener) => listener());
}

/** Progress for the given day; yesterday's answers are ignored. */
export function useQuizProgress(day: string): QuizProgress | null {
  const stored = useSyncExternalStore(subscribe, read, () => null);
  return stored?.day === day ? stored : null;
}
