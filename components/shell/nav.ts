import { Clapperboard, Flame, Gamepad2, GraduationCap, House, LayoutGrid, Sparkles, UserRound, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  /** Short label for the mobile tab bar. */
  short: string;
  icon: LucideIcon;
  /** Icon tint when inactive. */
  tint: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: '/', label: 'Home', short: 'Home', icon: House, tint: '#F8FAFC' },
  { href: '/games', label: 'All Games', short: 'Games', icon: Gamepad2, tint: '#38BDF8' },
  { href: '/categories', label: 'Categories', short: 'Categories', icon: LayoutGrid, tint: '#A78BFA' },
  { href: '/categories/educational', label: 'Educational Games', short: 'Learn', icon: GraduationCap, tint: '#A3E635' },
  { href: '/collections/popular', label: 'Popular Games', short: 'Popular', icon: Flame, tint: '#FB923C' },
  { href: '/collections/new', label: 'New Games', short: 'New', icon: Sparkles, tint: '#FACC15' },
  { href: '/courses', label: 'Video Courses', short: 'Courses', icon: Clapperboard, tint: '#2DD4BF' },
];

export const ACCOUNT_NAV: NavItem = {
  href: '/learner-dashboard',
  label: 'My Games',
  short: 'Me',
  icon: UserRound,
  tint: '#F472B6',
};

export const FOOTER_LINKS = [
  { href: '/info/about', label: 'About' },
  { href: '/info/safety', label: 'Safety' },
  { href: '/info/privacy', label: 'Privacy' },
  { href: '/info/terms', label: 'Terms' },
  { href: '/info/contact', label: 'Contact' },
];

/** Exact match for "/" and category roots; prefix match for sections with sub-pages. */
export function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/categories') return pathname === '/categories' || /^\/categories\/(?!educational$)/.test(pathname);
  if (href === '/games') return pathname === '/games' || pathname === '/search';
  return pathname === href || pathname.startsWith(`${href}/`);
}
