import type { Metadata } from 'next';
import { ActorDetailView } from '@/views/ActorDetailView';

export const metadata: Metadata = {
  title: 'Actor',
};

export default async function ActorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ActorDetailView id={id} />;
}
