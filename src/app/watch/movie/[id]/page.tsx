import type { Metadata } from 'next';
import { StreamMovieView } from '@/views/StreamMovieView';

export const metadata: Metadata = {
  title: 'Watch Movie',
};

export default async function WatchMovieAliasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StreamMovieView id={id} />;
}
