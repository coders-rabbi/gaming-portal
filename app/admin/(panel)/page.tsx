import type { Metadata } from 'next';
import { OverviewScreen } from '@/components/admin/screens/OverviewScreen';

export const metadata: Metadata = { title: 'Dashboard' };

export default function AdminOverviewPage() {
  return <OverviewScreen />;
}
