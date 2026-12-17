import type { Metadata } from 'next';
import { AdminView } from '@/views/AdminView';

export const metadata: Metadata = { title: 'Admin' };

export default function AdminPage() {
  return <AdminView />;
}
