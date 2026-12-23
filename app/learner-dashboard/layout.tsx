import type { Metadata } from 'next';
import { RequireLearner } from '@/components/portal/RequireLearner';
import { NO_INDEX, PAGE_SEO, pageMetadata } from '@/lib/seo';

// Private page: has its own title but is hidden from search engines.
export const metadata: Metadata = {
  ...pageMetadata({ ...PAGE_SEO.dashboard, path: '/learner-dashboard' }),
  robots: NO_INDEX,
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <RequireLearner>{children}</RequireLearner>;
}
