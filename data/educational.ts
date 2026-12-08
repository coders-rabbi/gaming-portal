import type { RecentPlayRecord, UserProfile } from '@/types/portal';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Maya Lin',
  username: 'maya_explorer',
  email: 'maya.lin@brightplay.edu',
  ageGroup: '8–11',
  gradeLevel: 'Grade 5',
  favoriteSubject: 'Science & Math Puzzles',
  memberSince: 'September 2025',
  totalPlayedCount: 42,
};

/** Demo balances shown in the navbar after the frontend-only sign in. */
export const DEMO_WALLET = { coins: 23000, tokens: 830 };

/** Favorites and recent plays start empty; they hold game keys ("<category>/<game>"). */
export const DEFAULT_FAVORITE_SLUGS: string[] = [];

export const DEFAULT_RECENT_PLAYS: RecentPlayRecord[] = [];