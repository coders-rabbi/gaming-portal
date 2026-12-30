/**
 * A logged-in learner's saved game scores. Server side: kiduland-server
 * module game-scores. Every call needs the learner's login.
 */
import { api } from "@/lib/api/client";

export interface GameScoreRecord {
  /** "<category>/<slug>", e.g. "casual/combo-kings" */
  gameSlug: string;
  bestScore: number;
  lastScore: number;
  bestLevel: number;
  /** Scores saved in this game (finished rounds), not page visits */
  plays: number;
  lastPlayedAt: string | null;
  /** True for games where a smaller score is better (a time) */
  lowerIsBetter: boolean;
}

export interface SubmitScoreResult {
  /** False when the server skipped it (sent too soon after the last one) */
  saved: boolean;
  isNewBest?: boolean;
  score?: GameScoreRecord;
}

export const gameScoresService = {
  submit: (game: string, score: number, level?: number): Promise<SubmitScoreResult> =>
    api
      .post<{ data?: SubmitScoreResult }>("/game-scores", { game, score, level }, { auth: true })
      .then((res) => res.data ?? { saved: false }),

  /** All the learner's scores, most recently played first. */
  mine: (): Promise<GameScoreRecord[]> =>
    api.get<{ data?: GameScoreRecord[] }>("/game-scores/me", { auth: true }).then((res) => res.data ?? []),

  /** The learner's scores in one game; null before the first saved score. */
  forGame: (game: string): Promise<GameScoreRecord | null> =>
    api
      .get<{ data?: GameScoreRecord }>(`/game-scores/me/${game}`, { auth: true })
      .then((res) => res.data ?? null),
};
