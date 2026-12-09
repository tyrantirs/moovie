import type { Metadata } from 'next';
import { MovieDetailView } from '@/views/MovieDetailView';

export const metadata: Metadata = {
  title: 'Movie',
};

export default async function MoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MovieDetailView id={id} />;
}
