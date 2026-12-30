import type { Metadata } from 'next';
import { CourseUploadScreen } from '@/components/admin/screens/CourseUploadScreen';

export const metadata: Metadata = { title: 'Add course' };

export default function AddCoursePage() {
  return <CourseUploadScreen />;
}
