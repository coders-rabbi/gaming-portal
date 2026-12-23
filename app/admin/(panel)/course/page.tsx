import type { Metadata } from 'next';
import { PlaceholderScreen } from '@/components/admin/screens/PlaceholderScreen';

export const metadata: Metadata = { title: 'Course' };

export default function CoursePage() {
  return <PlaceholderScreen section="course" />;
}
