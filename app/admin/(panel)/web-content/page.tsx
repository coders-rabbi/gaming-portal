import type { Metadata } from 'next';
import { PlaceholderScreen } from '@/components/admin/screens/PlaceholderScreen';

export const metadata: Metadata = { title: 'Web content' };

export default function WebContentPage() {
  return <PlaceholderScreen section="web-content" />;
}
