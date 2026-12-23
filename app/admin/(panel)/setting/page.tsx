import type { Metadata } from 'next';
import { PlaceholderScreen } from '@/components/admin/screens/PlaceholderScreen';

export const metadata: Metadata = { title: 'Setting' };

export default function SettingPage() {
  return <PlaceholderScreen section="setting" />;
}
