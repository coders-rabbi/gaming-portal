import type { Metadata } from 'next';
import { GameUploadScreen } from '@/components/admin/screens/GameUploadScreen';

export const metadata: Metadata = { title: 'Add game' };

export default function AddGamePage() {
  return <GameUploadScreen />;
}
