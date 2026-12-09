import type { Metadata } from 'next';
import { TVShowsView } from '@/views/TVShowsView';

export const metadata: Metadata = {
  title: 'TV Shows',
};

export default function TVShowsPage() {
  return <TVShowsView />;
}
