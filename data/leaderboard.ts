/** Demo scores until a real leaderboard backend exists. */
export interface LeaderboardEntry {
  name: string;
  score: number;
}

const DEMO_PLAYERS = [
  'StarFox',
  'PixelPanda',
  'RocketRina',
  'MathWizard',
  'BlueComet',
  'TinyTiger',
  'NovaKid',
  'LuckyOwl',
  'SkyRider',
  'BrainyBee',
];

/** Same slug always gives the same board, so server and browser render alike. */
export function getLeaderboard(slug: string): LeaderboardEntry[] {
  let seed = 0;
  for (const char of slug) seed = (seed * 31 + char.charCodeAt(0)) % 100003;

  let score = 9000 + (seed % 900);

  return DEMO_PLAYERS.map((_, index) => {
    const entry = {
      name: DEMO_PLAYERS[(seed + index * 3) % DEMO_PLAYERS.length],
      score,
    };
    score -= 180 + ((seed >> index % 8) % 240);
    return entry;
  });
}
