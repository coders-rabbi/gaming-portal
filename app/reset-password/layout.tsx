import type { Metadata } from 'next';
import { NO_INDEX, pageMetadata } from '@/lib/seo';

// Opened from the reset email: has its own title but is hidden from search engines.
export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Set a New Password',
    description: 'Choose a new password for your KiduLand account.',
    path: '/reset-password',
  }),
  robots: NO_INDEX,
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
