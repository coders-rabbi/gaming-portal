import type { Metadata } from 'next';
import { AdminAuthProvider } from '@/components/admin/AdminAuthProvider';
import { NO_INDEX } from '@/lib/seo';

// Private page: never in search results.
export const metadata: Metadata = {
  title: { absolute: 'Admin Login — KiduLand Admin' },
  robots: NO_INDEX,
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>;
}
