export interface RecentPlayRecord {
  gameSlug: string;
  playedAtLabel: string;
  sessionMinutes: number;
}

export interface WalletTransaction {
  id: string;
  label: string;
  tokens: number;
  coins: number;
  at: string;
}

export interface Wallet {
  coins: number;
  tokens: number;
  history: WalletTransaction[];
}

export interface UserProfile {
  name: string;
  username: string;
  email: string;
  ageGroup: "5–7" | "8–11" | "12–15";
  gradeLevel: string;
  favoriteSubject: string;
  memberSince: string;
  totalPlayedCount: number;
}

/**
 * Scalable contracts reserved for future Developer Portal integration.
 * Not rendered or wired in this frontend-only phase.
 */
export type PortalAccountRole = "learner" | "parent" | "educator" | "developer";

export type GameSubmissionStatus =
  | "draft"
  | "in_review"
  | "changes_requested"
  | "approved"
  | "published";

export interface DeveloperGameSubmission {
  submissionId: string;
  gameTitle: string;
  categorySlug: string;
  status: GameSubmissionStatus;
  submittedAt: string;
  monthlyPlays?: number;
}
