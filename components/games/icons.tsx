import {
  Brain,
  BrainCircuit,
  Calculator,
  Castle,
  Flag,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Lightbulb,
  BookOpenText,
  Mountain,
  Palette,
  Puzzle,
  Swords,
  Target,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { GenreIconName, Subject } from '@/data/collections';

export const GENRE_ICONS: Record<GenreIconName, LucideIcon> = {
  swords: Swords,
  mountain: Mountain,
  flag: Flag,
  puzzle: Puzzle,
  trophy: Trophy,
  gamepad: Gamepad2,
  castle: Castle,
  users: Users,
  brain: Brain,
  graduation: GraduationCap,
  palette: Palette,
};

export const SUBJECT_ICONS: Record<Subject['icon'], LucideIcon> = {
  calculator: Calculator,
  flask: FlaskConical,
  memory: BrainCircuit,
  lightbulb: Lightbulb,
  book: BookOpenText,
  target: Target,
};
