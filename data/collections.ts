/**
 * ============================================================================
 *  KIDULAND COLLECTIONS — editorial data that the game folders cannot tell us.
 * ============================================================================
 *
 *  Games themselves are still discovered automatically from public/games/ (see
 *  lib/gameLibrary.ts). This file only adds the curated layer on top:
 *
 *   1. GENRES        -> the "Game Categories" tiles (Action, Puzzle, Racing ...)
 *   2. GAME_GENRES   -> which genres each game belongs to
 *   3. SUBJECTS      -> learning subjects shown in the Educational section
 *   4. GAME_SUBJECTS -> which subjects each game practises
 *   5. GAME_ADDED_AT -> the date each game joined (taken from git history)
 *   6. POPULAR_GAMES -> the hand-picked order of the "Popular Games" row
 *
 *  Keys are "<category>/<game>" exactly as in the URL /games/<category>/<game>.
 *  A key that no longer matches a game is ignored, so nothing breaks when a
 *  game folder is renamed or removed. A genre or subject with no games is
 *  hidden automatically — never shown empty.
 *
 *  There is no play-count backend yet, so "Popular" is an editorial pick.
 *  Swap POPULAR_GAMES for real numbers once they exist.
 */

export type GenreIconName =
  | 'swords'
  | 'mountain'
  | 'flag'
  | 'puzzle'
  | 'trophy'
  | 'gamepad'
  | 'castle'
  | 'users'
  | 'brain'
  | 'graduation'
  | 'palette';

export interface Genre {
  slug: string;
  name: string;
  /** One line shown on the genre page. */
  description: string;
  icon: GenreIconName;
  /** Tile gradient [from, to]. */
  colors: [string, string];
  /**
   * When a real game folder category has the same meaning, the tile links to
   * /categories/<categorySlug> and its games are exactly that folder's games.
   */
  categorySlug?: string;
}

/* ---------------------------------------------------------------- 1. genres */

export const GENRES: Genre[] = [
  {
    slug: 'action',
    name: 'Action',
    description: 'Fast moves, quick reflexes and non-stop fun.',
    icon: 'swords',
    colors: ['#7C3AED', '#4C1D95'],
  },
  {
    slug: 'adventure',
    name: 'Adventure',
    description: 'Run, fly and explore new worlds.',
    icon: 'mountain',
    colors: ['#0EA5E9', '#1E3A8A'],
  },
  {
    slug: 'racing',
    name: 'Racing',
    description: 'Bikes, cars and rickshaws — race to the finish line.',
    icon: 'flag',
    colors: ['#F43F5E', '#9F1239'],
    categorySlug: 'racing',
  },
  {
    slug: 'puzzle',
    name: 'Puzzle',
    description: 'Sort, match and solve clever puzzles.',
    icon: 'puzzle',
    colors: ['#22C55E', '#166534'],
  },
  {
    slug: 'sports',
    name: 'Sports',
    description: 'Aim, throw and catch your way to the top score.',
    icon: 'trophy',
    colors: ['#3B82F6', '#1E3A8A'],
  },
  {
    slug: 'arcade',
    name: 'Arcade',
    description: 'Classic pick-up-and-play arcade action.',
    icon: 'gamepad',
    colors: ['#14B8A6', '#115E59'],
  },
  {
    slug: 'strategy',
    name: 'Strategy',
    description: 'Plan ahead and outsmart the challenge.',
    icon: 'castle',
    colors: ['#A855F7', '#581C87'],
  },
  {
    slug: 'multiplayer',
    name: 'Multiplayer',
    description: 'Play together with friends.',
    icon: 'users',
    colors: ['#6366F1', '#312E81'],
  },
  {
    slug: 'brain',
    name: 'Brain Games',
    description: 'Quizzes and challenges that train your brain.',
    icon: 'brain',
    colors: ['#F97316', '#9A3412'],
  },
  {
    slug: 'educational',
    name: 'Educational',
    description: 'Learn math, science, words and more while you play.',
    icon: 'graduation',
    colors: ['#06B6D4', '#155E75'],
    categorySlug: 'educational',
  },
  {
    slug: 'creative',
    name: 'Creative',
    description: 'Colour, design and dress up — make it your own.',
    icon: 'palette',
    colors: ['#EC4899', '#9D174D'],
  },
];

/* ----------------------------------------------------------- 2. game genres */

/** Racing and Educational come from the folder category, so they are not repeated here. */
export const GAME_GENRES: Record<string, string[]> = {
  'casual/archer-master': ['action', 'sports'],
  'casual/block-blaster': ['puzzle', 'arcade', 'brain'],
  'casual/chor-police': ['action', 'adventure', 'arcade'],
  'casual/dress-up': ['creative'],
  'casual/fishing-fun': ['arcade', 'sports'],
  'casual/fruit-cutter': ['action', 'arcade'],
  'casual/helicopter': ['arcade', 'action'],
  'casual/hidden-objects': ['puzzle', 'brain'],
  'casual/magic-sort': ['puzzle', 'brain'],
  'casual/picture-puzzle': ['puzzle', 'brain'],
  'educational/bazar-shop': ['brain'],
  'educational/clock-master': ['brain'],
  'educational/coloring-book': ['creative'],
  'educational/eco-hero': ['puzzle'],
  'educational/flag-quiz': ['brain'],
  'educational/kids-learning': ['brain'],
  'educational/number-correction': ['puzzle', 'brain'],
  'educational/planet-journey': ['adventure', 'arcade'],
  'educational/word-game': ['puzzle', 'brain'],
  'racing/rickshaw-ride': ['arcade'],
  'racing/bandarban-express': ['adventure', 'action'],
  'educational/math-rocket': ['action', 'arcade', 'brain'],
  'educational/robo-coder': ['puzzle', 'strategy', 'brain'],
  'educational/spell-castle': ['action', 'brain'],
  'educational/safari-science': ['adventure'],
  'educational/pizza-chef': ['puzzle', 'brain'],
  'educational/story-time': ['creative', 'brain'],
  'educational/number-stairs': ['puzzle', 'brain'],
  'educational/shadow-match': ['puzzle', 'brain'],
  'educational/what-changed': ['puzzle', 'brain'],
  'educational/who-first': ['puzzle', 'brain'],
  'educational/robot-path': ['puzzle', 'strategy', 'brain'],
  'educational/animal-maze': ['puzzle', 'adventure'],
  'educational/bangla-alphabet-adventure': ['adventure', 'brain'],
  'educational/abc-jungle-safari': ['adventure', 'brain'],
  'educational/word-builder': ['puzzle', 'brain'],
  'educational/mini-supermarket': ['brain'],
  'educational/road-safety': ['adventure', 'brain'],
  'educational/electricity-builder': ['puzzle', 'brain'],
  'educational/magnet-mission': ['puzzle', 'brain'],
  'educational/body-buddy': ['brain'],
  'casual/breakout': ['arcade', 'action'],
  'casual/sundarban-rangers': ['action', 'adventure'],
  'casual/pen-fight': ['strategy', 'multiplayer', 'arcade'],
  'casual/rubber-band-wars': ['arcade', 'multiplayer', 'strategy'],
  'casual/paper-football': ['arcade', 'multiplayer', 'action'],
  'casual/combo-kings': ['action'],
  'casual/flappy-bird': ['arcade', 'adventure'],
  'casual/memory-game': ['puzzle', 'brain'],
  'casual/tic-tac-toe': ['strategy', 'multiplayer', 'brain'],
};

/* -------------------------------------------------------------- 3. subjects */

export interface Subject {
  slug: string;
  name: string;
  icon: 'calculator' | 'flask' | 'memory' | 'lightbulb' | 'book' | 'target';
  color: string;
  /** Shown on a game's page under "Skills You Can Develop". */
  skill: string;
}

export const SUBJECTS: Subject[] = [
  { slug: 'math', name: 'Mathematics', icon: 'calculator', color: '#38BDF8', skill: 'Numbers, counting and money sense' },
  { slug: 'science', name: 'Science', icon: 'flask', color: '#A3E635', skill: 'Curiosity about science and nature' },
  { slug: 'memory', name: 'Memory', icon: 'memory', color: '#F472B6', skill: 'Memory and recall' },
  { slug: 'logic', name: 'Logic', icon: 'lightbulb', color: '#FACC15', skill: 'Logical thinking' },
  { slug: 'vocabulary', name: 'Vocabulary', icon: 'book', color: '#FB923C', skill: 'Reading, letters and new words' },
  { slug: 'problem-solving', name: 'Problem Solving', icon: 'target', color: '#8B5CF6', skill: 'Problem solving' },
];

/* --------------------------------------------------------- 4. game subjects */

export const GAME_SUBJECTS: Record<string, string[]> = {
  'educational/baby-balloon-pop': ['vocabulary'],
  'educational/bazar-shop': ['math', 'problem-solving'],
  'educational/clock-master': ['math'],
  'educational/eco-hero': ['science', 'problem-solving'],
  'educational/flag-quiz': ['memory'],
  'educational/kids-learning': ['math', 'vocabulary'],
  'educational/number-correction': ['math', 'logic'],
  'educational/planet-journey': ['science'],
  'educational/science-experiment': ['science', 'problem-solving'],
  'educational/word-game': ['vocabulary'],
  'casual/hidden-objects': ['memory'],
  'casual/magic-sort': ['logic', 'problem-solving'],
  'casual/picture-puzzle': ['logic', 'memory'],
  'casual/block-blaster': ['logic'],
  'educational/math-rocket': ['math'],
  'educational/robo-coder': ['logic', 'problem-solving'],
  'educational/spell-castle': ['vocabulary'],
  'educational/safari-science': ['science', 'memory'],
  'educational/pizza-chef': ['math', 'problem-solving'],
  'educational/story-time': ['vocabulary'],
  'educational/number-stairs': ['math', 'logic'],
  'educational/shadow-match': ['logic'],
  'educational/what-changed': ['memory'],
  'educational/who-first': ['logic'],
  'educational/robot-path': ['logic', 'problem-solving'],
  'educational/animal-maze': ['logic', 'problem-solving'],
  'educational/bangla-alphabet-adventure': ['vocabulary'],
  'educational/abc-jungle-safari': ['vocabulary'],
  'educational/word-builder': ['vocabulary'],
  'educational/mini-supermarket': ['math', 'problem-solving'],
  'educational/road-safety': ['problem-solving'],
  'educational/electricity-builder': ['science', 'logic'],
  'educational/magnet-mission': ['science'],
  'educational/body-buddy': ['science', 'memory'],
  'casual/memory-game': ['memory'],
  'casual/tic-tac-toe': ['logic'],
};

/** Skills that a genre trains; used after subject skills on a game's page. */
export const GENRE_SKILLS: Record<string, string> = {
  action: 'Reflexes and hand-eye coordination',
  adventure: 'Exploring and quick decisions',
  racing: 'Reaction speed and focus',
  puzzle: 'Pattern spotting',
  sports: 'Aim and precision',
  arcade: 'Timing and concentration',
  strategy: 'Planning ahead',
  brain: 'Critical thinking',
  creative: 'Creativity and self-expression',
};

/* ------------------------------------------------------------ 5. added date */

/**
 * First commit that added each game (git log). A game missing from this list is
 * treated as brand new, so a freshly dropped folder lands first in "New Games".
 */
export const GAME_ADDED_AT: Record<string, string> = {
  'educational/bangla-alphabet-adventure': '2026-12-14',
  'educational/abc-jungle-safari': '2026-12-14',
  'educational/word-builder': '2026-12-14',
  'educational/mini-supermarket': '2026-12-14',
  'educational/road-safety': '2026-12-14',
  'educational/electricity-builder': '2026-12-14',
  'educational/magnet-mission': '2026-12-14',
  'casual/breakout': '2026-12-14',
  'casual/combo-kings': '2026-12-24',
  'casual/sundarban-rangers': '2026-12-20',
  'casual/pen-fight': '2026-12-24',
  'casual/flappy-bird': '2026-12-14',
  'casual/memory-game': '2026-12-14',
  'casual/tic-tac-toe': '2026-12-14',
  'educational/story-time': '2026-12-13',
  'educational/number-stairs': '2026-12-13',
  'educational/shadow-match': '2026-12-13',
  'educational/what-changed': '2026-12-13',
  'educational/who-first': '2026-12-13',
  'educational/robot-path': '2026-12-13',
  'educational/animal-maze': '2026-12-13',
  'educational/math-rocket': '2026-12-13',
  'educational/robo-coder': '2026-12-13',
  'educational/spell-castle': '2026-12-13',
  'educational/safari-science': '2026-12-13',
  'educational/pizza-chef': '2026-12-13',
  'educational/flag-quiz': '2026-12-10',
  'educational/eco-hero': '2026-12-10',
  'casual/archer-master': '2026-12-08',
  'casual/block-blaster': '2026-12-08',
  'casual/chor-police': '2026-12-08',
  'casual/dress-up': '2026-12-08',
  'casual/fishing-fun': '2026-12-08',
  'casual/fruit-cutter': '2026-12-08',
  'casual/helicopter': '2026-12-08',
  'casual/hidden-objects': '2026-12-08',
  'casual/magic-sort': '2026-12-08',
  'casual/picture-puzzle': '2026-12-08',
  'educational/baby-balloon-pop': '2026-12-08',
  'educational/bazar-shop': '2026-12-08',
  'educational/clock-master': '2026-12-08',
  'educational/coloring-book': '2026-12-08',
  'educational/kids-learning': '2026-12-08',
  'educational/number-correction': '2026-12-08',
  'educational/planet-journey': '2026-12-08',
  'educational/science-experiment': '2026-12-08',
  'educational/word-game': '2026-12-08',
  'racing/bike-racing': '2026-12-08',
  'racing/car-racing': '2026-12-08',
  'racing/rickshaw-ride': '2026-12-08',
};

/* --------------------------------------------------------- 6. popular games */

/** Editorial order of the homepage "Popular Games" row (no play counts exist yet). */
export const POPULAR_GAMES: string[] = [
  'educational/math-rocket',
  'casual/chor-police',
  'educational/robo-coder',
  'racing/car-racing',
  'casual/sundarban-rangers',
  'casual/pen-fight',
  'casual/combo-kings',
  'educational/spell-castle',
  'casual/magic-sort',
  'casual/block-blaster',
  'casual/fruit-cutter',
  'racing/bike-racing',
  'educational/flag-quiz',
  'casual/archer-master',
  'casual/picture-puzzle',
  'casual/helicopter',
  'educational/planet-journey',
  'racing/rickshaw-ride',
];
