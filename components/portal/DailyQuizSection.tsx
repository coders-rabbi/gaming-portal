"use client";

import { useState } from 'react';
import { BookOpen, Calculator, ChevronDown, FlaskConical, Users, type LucideIcon } from 'lucide-react';
import { SectionHeading } from '@/components/portal/SectionHeading';
import { QuizDialog } from '@/components/portal/QuizDialog';
import { usePortal } from '@/components/portal/PortalProvider';
import {
  getDayKey,
  getDemoContestants,
  QUIZ_TOPICS,
  TOTAL_QUESTIONS,
  type Contestant,
  type QuizTopicId,
} from '@/data/dailyQuiz';
import { useQuizProgress } from '@/lib/quizStore';
import { countCorrect } from '@/lib/quizScore';

const TOPIC_STYLES: Record<QuizTopicId, { icon: LucideIcon; tone: string }> = {
  science: { icon: FlaskConical, tone: 'bg-[#5EEAD4] text-[#134E4A]' },
  math: { icon: Calculator, tone: 'bg-[#8FAAFF] text-[#172554]' },
  knowledge: { icon: BookOpen, tone: 'bg-[#FFD54F] text-[#172554]' },
};

const RANK_STYLES = [
  'bg-[#FFD54F] text-[#172554]',
  'bg-[#CBD5E1] text-[#172554]',
  'bg-[#F59E5B] text-[#172554]',
];

const CARD = 'flex flex-col rounded-2xl bg-surface border border-line p-5 sm:p-6';

const sum = (record: Record<QuizTopicId, number>) => Object.values(record).reduce((a, b) => a + b, 0);
const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;

export function DailyQuizSection() {
  const { hydrated, isLoggedIn, profile } = usePortal();
  // The day depends on the visitor's clock, so it is only known in the browser.
  const day = hydrated ? getDayKey() : '';
  const progress = useQuizProgress(day);
  const [open, setOpen] = useState(false);

  const answered = {} as Record<QuizTopicId, number>;
  for (const topic of QUIZ_TOPICS) answered[topic.id] = progress?.answers[topic.id].length ?? 0;
  const done = sum(answered);

  const contestants: Contestant[] = day ? getDemoContestants(day) : [];
  if (progress && done > 0) {
    contestants.push({
      name: isLoggedIn ? profile.name : 'You',
      answered,
      correct: countCorrect(progress.answers, day).byTopic,
      seconds: progress.seconds,
      isYou: true,
    });
  }
  contestants.sort((a, b) => sum(b.correct) - sum(a.correct) || a.seconds - b.seconds);

  const buttonLabel = done === 0 ? 'Start Quiz' : done < TOTAL_QUESTIONS ? 'Continue Quiz' : 'View Result';

  return (
    <section aria-label="Daily quiz challenge" className="py-10 sm:py-12">
      <SectionHeading
        title="Daily Quiz Challenge"
        subtitle="A new quiz every day in three topics. Answer them all and see where you stand."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Today's quiz */}
        <div className={CARD}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-2xl font-bold uppercase text-ink">Today&apos;s Quiz</h3>
            <span className="text-sm font-mono tabular-nums text-subtle">
              {done}/{TOTAL_QUESTIONS}
            </span>
          </div>

          <ul className="mt-4 space-y-3">
            {QUIZ_TOPICS.map((topic) => {
              const { icon: Icon, tone } = TOPIC_STYLES[topic.id];
              const count = answered[topic.id];
              return (
                <li key={topic.id} className="flex items-center gap-3 rounded-xl bg-soft p-3.5">
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${tone}`} aria-hidden="true">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-sm font-bold text-ink">{topic.name}</span>
                      <span className="text-sm font-mono tabular-nums text-link">
                        {count}/{topic.perDay}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${topic.name} questions answered`}
                      aria-valuemin={0}
                      aria-valuemax={topic.perDay}
                      aria-valuenow={count}
                      className="mt-2 h-1.5 rounded-full bg-soft-2 overflow-hidden"
                    >
                      <div
                        className="h-full rounded-full bg-[#FFD54F] transition-[width] duration-300"
                        style={{ width: `${(count / topic.perDay) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-auto pt-5">
            <button
              type="button"
              disabled={!hydrated}
              onClick={() => setOpen(true)}
              className="w-full h-12 rounded-full bg-[#FFD54F] text-[#172554] text-sm font-bold uppercase tracking-wider hover:bg-[#FFC928] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link disabled:opacity-60"
            >
              {buttonLabel}
            </button>
          </div>
        </div>

        {/* Today's contestants */}
        <div className={CARD}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-2xl font-bold uppercase text-ink">Today&apos;s Contestants</h3>
            <span className="inline-flex items-center gap-1.5 text-sm font-mono tabular-nums text-subtle">
              <Users className="w-4 h-4" aria-hidden="true" />
              {contestants.length}
              <span className="sr-only">players</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-subtle">Select a player to see details. Other players are demo data.</p>

          <ol className="mt-4 space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {contestants.map((player, index) => (
              <li key={player.isYou ? 'you' : player.name}>
                <details
                  className={`group rounded-xl bg-soft ${player.isYou ? 'ring-1 ring-inset ring-[#FFD54F]' : ''}`}
                >
                  <summary className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFD54F]">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                        RANK_STYLES[index] ?? 'bg-soft-2 text-ink'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {player.name}
                        {player.isYou && player.name !== 'You' && ' (You)'}
                      </span>
                      <span className="block text-xs text-subtle">
                        {sum(player.answered) === TOTAL_QUESTIONS ? 'Completed' : 'In progress'} · {formatTime(player.seconds)}
                      </span>
                    </span>
                    <span className="text-sm font-mono tabular-nums text-link">
                      {sum(player.correct)}/{TOTAL_QUESTIONS}
                    </span>
                    <ChevronDown className="w-4 h-4 shrink-0 text-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <dl className="mx-3 border-t border-line py-2.5 space-y-1.5 text-xs">
                    {QUIZ_TOPICS.map((topic) => (
                      <div key={topic.id} className="flex justify-between gap-3">
                        <dt className="text-subtle">{topic.name}</dt>
                        <dd className="font-mono tabular-nums text-ink">
                          {player.correct[topic.id]} correct · {player.answered[topic.id]}/{topic.perDay} answered
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {day && <QuizDialog open={open} onOpenChange={setOpen} day={day} progress={progress} />}
    </section>
  );
}
