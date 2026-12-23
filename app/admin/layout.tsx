import type { Metadata } from 'next';
import { AdminAuthProvider } from '@/components/admin/AdminAuthProvider';
import { NO_INDEX } from '@/lib/seo';

// The whole admin area is private: never in search results.
export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s — KiduLand Admin' },
  robots: NO_INDEX,
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>;
}
