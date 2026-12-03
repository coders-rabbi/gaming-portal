import type { EducationalPillar, RecentPlayRecord, UserProfile } from '@/types/portal';

export const EDUCATIONAL_PILLARS: EducationalPillar[] = [
  {
    id: 'edu-mathematics',
    title: 'Mathematics',
    description:
      'From early counting and fractions to fast multiplication and geometry, turn abstract numbers into hands-on puzzles.',
    targetCategorySlug: 'math-games',
    skillsCount: '28+ Activities',
    accentHex: '#3563E9',
    theme: 'math',
  },
  {
    id: 'edu-vocabulary',
    title: 'English Vocabulary',
    description:
      'Grow spelling confidence, phonics fluency, and expressive word power through illustrated stories and letter quests.',
    targetCategorySlug: 'word-games',
    skillsCount: '22+ Activities',
    accentHex: '#55C8F5',
    theme: 'vocabulary',
  },
  {
    id: 'edu-knowledge',
    title: 'General Knowledge',
    description:
      'Explore geography, habitats, cultural landmarks, and everyday curiosity through playful adventure challenges.',
    targetCategorySlug: 'adventure-games',
    skillsCount: '16+ Activities',
    accentHex: '#F59E0B',
    theme: 'knowledge',
  },
  {
    id: 'edu-science',
    title: 'Science',
    description:
      'Experiment safely with solar orbits, plant growth, simple machines, and colorful lab discoveries.',
    targetCategorySlug: 'science-games',
    skillsCount: '19+ Activities',
    accentHex: '#48C78E',
    theme: 'science',
  },
  {
    id: 'edu-problem-solving',
    title: 'Problem Solving',
    description:
      'Develop step-by-step logic, spatial rotation, and strategic foresight without stress or noisy timers.',
    targetCategorySlug: 'logic-games',
    skillsCount: '38+ Activities',
    accentHex: '#3563E9',
    theme: 'problem-solving',
  },
  {
    id: 'edu-memory',
    title: 'Memory Development',
    description:
      'Boost working memory, concentration, and pattern recall with rhythmic sequence and card-matching games.',
    targetCategorySlug: 'memory-games',
    skillsCount: '18+ Activities',
    accentHex: '#48C78E',
    theme: 'memory',
  },
];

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

export const DEFAULT_FAVORITE_SLUGS: string[] = [
  'math-challenge',
  'science-explorer',
  'word-master',
  'brain-puzzle',
];

export const DEFAULT_RECENT_PLAYS: RecentPlayRecord[] = [
  {
    gameSlug: 'science-explorer',
    playedAtLabel: 'Today · 4:15 PM',
    sessionMinutes: 18,
  },
  {
    gameSlug: 'math-challenge',
    playedAtLabel: 'Yesterday · 5:00 PM',
    sessionMinutes: 14,
  },
  {
    gameSlug: 'fraction-factory',
    playedAtLabel: '2 days ago',
    sessionMinutes: 12,
  },
  {
    gameSlug: 'memory-match',
    playedAtLabel: '4 days ago',
    sessionMinutes: 9,
  },
  {
    gameSlug: 'word-master',
    playedAtLabel: 'Last week',
    sessionMinutes: 16,
  },
];
