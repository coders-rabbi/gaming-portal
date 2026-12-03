"use client";

import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getDailyQuestions, QUIZ_TOPICS, TOTAL_QUESTIONS, type QuizTopicId } from '@/data/dailyQuiz';
import { emptyProgress, recordAnswer, type QuizProgress } from '@/lib/quizStore';
import { countCorrect } from '@/lib/quizScore';

const PRIMARY =
  'inline-flex items-center justify-center w-full h-11 rounded-full bg-[#FFD54F] text-[#172554] text-sm font-bold hover:bg-[#FFC928] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link';

interface QuizDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: string;
  progress: QuizProgress | null;
}

export function QuizDialog({ open, onOpenChange, day, progress }: QuizDialogProps) {
  const answers = (progress ?? emptyProgress(day)).answers;
  /** The question just answered stays on screen until "Next". */
  const [review, setReview] = useState<{ topic: QuizTopicId; index: number } | null>(null);
  const shownAt = useRef(0);

  const pendingTopic = QUIZ_TOPICS.find((topic) => answers[topic.id].length < topic.perDay);
  const topic = review ? QUIZ_TOPICS.find((item) => item.id === review.topic) : pendingTopic;
  const index = review ? review.index : topic ? answers[topic.id].length : 0;
  const question = topic ? getDailyQuestions(topic, day)[index] : undefined;
  const picked = topic ? answers[topic.id][index] : undefined;

  const startTimer = () => {
    shownAt.current = Date.now();
  };

  useEffect(() => {
    if (open) startTimer();
  }, [open]);

  const changeOpen = (next: boolean) => {
    if (!next) setReview(null);
    onOpenChange(next);
  };

  const choose = (option: number) => {
    if (!topic || picked !== undefined) return;
    const seconds = shownAt.current ? Math.min(120, Math.round((Date.now() - shownAt.current) / 1000)) : 0;
    setReview({ topic: topic.id, index });
    recordAnswer(day, topic.id, option, seconds);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="bg-surface text-ink sm:max-w-md p-5">
        {topic && question ? (
          <>
            <DialogHeader>
              <DialogDescription className="text-xs font-bold uppercase tracking-wider text-link">
                {topic.name} · Question {index + 1} of {topic.perDay}
              </DialogDescription>
              <DialogTitle className="font-heading text-lg font-bold leading-snug pr-6">
                {question.prompt}
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-2">
              {question.options.map((option, optionIndex) => {
                const answered = picked !== undefined;
                const isRight = answered && optionIndex === question.answer;
                const isWrongPick = answered && optionIndex === picked && !isRight;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-disabled={answered}
                    aria-pressed={optionIndex === picked}
                    onClick={() => choose(optionIndex)}
                    className={`flex items-center justify-between gap-3 min-h-11 rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F] ${
                      isRight
                        ? 'border-success bg-soft text-success'
                        : isWrongPick
                          ? 'border-danger bg-soft text-danger'
                          : `border-line-strong text-ink ${answered ? 'opacity-60' : 'hover:bg-soft cursor-pointer'}`
                    }`}
                  >
                    <span>{option}</span>
                    {isRight && <Check className="w-4 h-4 shrink-0" aria-label="Correct answer" />}
                    {isWrongPick && <X className="w-4 h-4 shrink-0" aria-label="Your answer, incorrect" />}
                  </button>
                );
              })}
            </div>

            <p role="status" className="min-h-5 text-sm font-semibold">
              {picked !== undefined &&
                (picked === question.answer ? (
                  <span className="text-success">Correct, well done!</span>
                ) : (
                  <span className="text-danger">Not quite. The right answer is marked.</span>
                ))}
            </p>

            {picked !== undefined && (
              <button
                type="button"
                className={PRIMARY}
                onClick={() => {
                  setReview(null);
                  startTimer();
                }}
              >
                {pendingTopic ? 'Next Question' : 'See Result'}
              </button>
            )}
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-bold uppercase">Quiz complete!</DialogTitle>
              <DialogDescription className="text-subtle">
                You got {countCorrect(answers, day).total} of {TOTAL_QUESTIONS} right. Come back tomorrow for a new quiz.
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-2">
              {QUIZ_TOPICS.map((item) => (
                <li key={item.id} className="flex justify-between rounded-xl bg-soft px-4 py-3 text-sm font-semibold">
                  <span>{item.name}</span>
                  <span className="font-mono tabular-nums text-link">
                    {countCorrect(answers, day).byTopic[item.id]}/{item.perDay}
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" className={PRIMARY} onClick={() => changeOpen(false)}>
              Done
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
