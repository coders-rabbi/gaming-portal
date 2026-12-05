export type AgeGroup = "All" | "5-7" | "8-11" | "12-15";

export type CategorySlug =
  | "math-games"
  | "puzzle-games"
  | "brain-games"
  | "memory-games"
  | "science-games"
  | "adventure-games"
  | "strategy-games"
  | "word-games"
  | "logic-games"
  | "creative-games";

export type CategoryIconKey =
  | "Calculator"
  | "Puzzle"
  | "Brain"
  | "Layers"
  | "FlaskConical"
  | "Compass"
  | "Crown"
  | "BookOpen"
  | "Cpu"
  | "Palette";

export interface Category {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  gameCount: number;
  iconKey: CategoryIconKey;
  accentHex: string;
  softBgClass: string;
  iconColorClass: string;
  ageFocus: string;
}

export type GameIllustrationTheme =
  | "color-sort"
  | "fraction-factory"
  | "logic-maze"
  | "planet-orbit"
  | "spelling-safari"
  | "junior-chess"
  | "pattern-studio"
  | "eco-guardians"
  | "number-ninja"
  | "story-forge"
  | "pixel-painter"
  | "mind-vault"
  | "sky-quest"
  | "sky-helicopter"
  | "number-connect"
  | "block-blaster"
  | "bangladesh-highway"
  | "bike-racing"
  | "word-game";

export interface Game {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  categorySlug: CategorySlug;
  categoryName: string;
  ageRange: "5–7" | "8–11" | "12–15" | "6–12" | "7–14" | "5–10" | "9–15";
  ageGroupBucket: Exclude<AgeGroup, "All">;
  playCount: number;
  playCountLabel: string;
  rating: number;
  isFeatured?: boolean;
  isNew?: boolean;
  isPopular?: boolean;
  addedDaysAgo: number;
  imageKey?:
    | "math-challenge"
    | "brain-puzzle"
    | "word-master"
    | "memory-match"
    | "science-explorer";
  illustrationTheme?: GameIllustrationTheme;
  howToPlay: string[];
  learningOutcomes: string[];
  estimatedMinutes: string;
  difficulty: "Beginner" | "Intermediate" | "Challenge";
  source?: "internal" | "zip" | "external";
  gameUrl?: string; // থাকলে iframe, না থাকলে "Coming Soon"
  orientation?: "portrait"; // লম্বা বোর্ডের গেমের জন্য উঁচু প্লেয়ার
  thumbnailUrl?: string;
  coverUrl?: string;
  developerName?: string;
}

export interface EducationalPillar {
  id: string;
  title: string;
  description: string;
  targetCategorySlug: CategorySlug;
  skillsCount: string;
  accentHex: string;
  theme:
    | "math"
    | "vocabulary"
    | "knowledge"
    | "science"
    | "problem-solving"
    | "memory"
    | "sky-helicopter";
}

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
  categorySlug: CategorySlug;
  status: GameSubmissionStatus;
  submittedAt: string;
  monthlyPlays?: number;
}
