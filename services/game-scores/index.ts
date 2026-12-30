/**
 * A logged-in learner's saved game scores. Server side: kiduland-server
 * module game-scores. Every call needs the learner's login.
 */
import { apiClient } from "../apiClient";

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

export const submitGameScore = async (
  game: string,
  score: number,
  level?: number,
): Promise<SubmitScoreResult> => {
  const data = await apiClient<SubmitScoreResult | undefined>("/game-scores", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ game, score, level }),
  });
  return data ?? { saved: false };
};

/** All the learner's scores, most recently played first. */
export const getMyScores = async (): Promise<GameScoreRecord[]> => {
  const data = await apiClient<GameScoreRecord[] | undefined>("/game-scores/me", {
    method: "GET",
    auth: true,
  });
  return data ?? [];
};

/** The learner's scores in one game; null before the first saved score. */
export const getMyGameScore = async (game: string): Promise<GameScoreRecord | null> => {
  const data = await apiClient<GameScoreRecord | undefined>(`/game-scores/me/${game}`, {
    method: "GET",
    auth: true,
  });
  return data ?? null;
};
