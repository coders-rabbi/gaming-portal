import type { Category } from '@/types/portal';

export const CATEGORIES: Category[] = [
  {
    slug: 'math-games',
    name: 'Math Games',
    shortName: 'Math',
    description:
      'Build quick mental arithmetic, fraction intuition, and geometry confidence through playful number quests.',
    gameCount: 28,
    iconKey: 'Calculator',
    accentHex: '#3563E9',
    softBgClass: 'bg-[#3563E9]/25',
    iconColorClass: 'text-[#8FAAFF] light:text-[#2851CC]',
    ageFocus: 'Ages 5–15',
  },
  {
    slug: 'puzzle-games',
    name: 'Puzzle Games',
    shortName: 'Puzzle',
    description:
      'Arrange shapes, untangle colorful paths, and solve visual riddles designed to stretch spatial reasoning.',
    gameCount: 24,
    iconKey: 'Puzzle',
    accentHex: '#55C8F5',
    softBgClass: 'bg-[#55C8F5]/15',
    iconColorClass: 'text-[#7DD3FC] light:text-[#0369A1]',
    ageFocus: 'Ages 5–14',
  },
  {
    slug: 'brain-games',
    name: 'Brain Games',
    shortName: 'Brain',
    description:
      'Challenge focus, reaction speed, and lateral thinking with bite-sized brainteasers for curious minds.',
    gameCount: 21,
    iconKey: 'Brain',
    accentHex: '#F59E0B',
    softBgClass: 'bg-[#FFD54F]/25',
    iconColorClass: 'text-[#FFD54F] light:text-[#B45309]',
    ageFocus: 'Ages 7–15',
  },
  {
    slug: 'memory-games',
    name: 'Memory Games',
    shortName: 'Memory',
    description:
      'Strengthen recall, visual attention, and sequence recognition with illustrated card-matching adventures.',
    gameCount: 18,
    iconKey: 'Layers',
    accentHex: '#48C78E',
    softBgClass: 'bg-[#48C78E]/15',
    iconColorClass: 'text-[#6EE7A8] light:text-[#15803D]',
    ageFocus: 'Ages 5–12',
  },
  {
    slug: 'science-games',
    name: 'Science Games',
    shortName: 'Science',
    description:
      'Explore planets, ecosystems, simple machines, and hands-on virtual experiments made for young explorers.',
    gameCount: 19,
    iconKey: 'FlaskConical',
    accentHex: '#48C78E',
    softBgClass: 'bg-[#48C78E]/15',
    iconColorClass: 'text-[#5EEAD4] light:text-[#0F766E]',
    ageFocus: 'Ages 6–15',
  },
  {
    slug: 'adventure-games',
    name: 'Adventure Games',
    shortName: 'Adventure',
    description:
      'Embark on story-driven learning expeditions where curiosity, map reading, and teamwork unlock new worlds.',
    gameCount: 16,
    iconKey: 'Compass',
    accentHex: '#3563E9',
    softBgClass: 'bg-[#3563E9]/25',
    iconColorClass: 'text-[#8FAAFF] light:text-[#2851CC]',
    ageFocus: 'Ages 7–15',
  },
  {
    slug: 'strategy-games',
    name: 'Strategy Games',
    shortName: 'Strategy',
    description:
      'Plan moves ahead, manage resources wisely, and outthink friendly AI opponents in turn-based classics.',
    gameCount: 15,
    iconKey: 'Crown',
    accentHex: '#F59E0B',
    softBgClass: 'bg-[#FFD54F]/25',
    iconColorClass: 'text-[#FFD54F] light:text-[#B45309]',
    ageFocus: 'Ages 8–15',
  },
  {
    slug: 'word-games',
    name: 'Word Games',
    shortName: 'Word',
    description:
      'Grow spelling mastery, reading comprehension, and creative vocabulary through joyful letter challenges.',
    gameCount: 22,
    iconKey: 'BookOpen',
    accentHex: '#55C8F5',
    softBgClass: 'bg-[#55C8F5]/15',
    iconColorClass: 'text-[#7DD3FC] light:text-[#0369A1]',
    ageFocus: 'Ages 5–14',
  },
  {
    slug: 'logic-games',
    name: 'Logic Games',
    shortName: 'Logic',
    description:
      'Practice deductive reasoning, coding sequences, and pattern rules step by step without pressure.',
    gameCount: 17,
    iconKey: 'Cpu',
    accentHex: '#3563E9',
    softBgClass: 'bg-[#3563E9]/25',
    iconColorClass: 'text-[#93C5FD] light:text-[#1D4ED8]',
    ageFocus: 'Ages 7–15',
  },
  {
    slug: 'creative-games',
    name: 'Creative Games',
    shortName: 'Creative',
    description:
      'Compose rhythms, mix colors, build pixel art, and design imaginative scenes that spark artistic confidence.',
    gameCount: 14,
    iconKey: 'Palette',
    accentHex: '#48C78E',
    softBgClass: 'bg-[#48C78E]/15',
    iconColorClass: 'text-[#6EE7A8] light:text-[#15803D]',
    ageFocus: 'Ages 5–13',
  },
];

export function getCategoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}
