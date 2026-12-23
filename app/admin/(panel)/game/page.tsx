import type { Metadata } from 'next';
import { GameTableScreen } from '@/components/admin/screens/GameTableScreen';

export const metadata: Metadata = { title: 'Games' };

export default function GamePage() {
  return <GameTableScreen />;
}
