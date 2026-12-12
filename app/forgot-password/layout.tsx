import type { Metadata } from 'next';
import { NO_INDEX, PAGE_SEO, pageMetadata } from '@/lib/seo';

// Private page: has its own title but is hidden from search engines.
export const metadata: Metadata = {
  ...pageMetadata({ ...PAGE_SEO.forgotPassword, path: '/forgot-password' }),
  robots: NO_INDEX,
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
