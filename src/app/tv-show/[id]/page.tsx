import type { Metadata } from 'next';
import { TVShowDetailView } from '@/views/TVShowDetailView';

export const metadata: Metadata = {
  title: 'TV Show',
};

export default async function TVShowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TVShowDetailView id={id} />;
}
