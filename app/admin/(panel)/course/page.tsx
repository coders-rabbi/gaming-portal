import type { Metadata } from 'next';
import { CourseTableScreen } from '@/components/admin/screens/CourseTableScreen';

export const metadata: Metadata = { title: 'Courses' };

export default function CoursePage() {
  return <CourseTableScreen />;
}
