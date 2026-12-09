import type { Metadata } from 'next';
import { StreamTVShowView } from '@/views/StreamTVShowView';

export const metadata: Metadata = {
  title: 'Watch Episode',
};

export default async function WatchTVAliasPage({
  params,
}: {
  params: Promise<{ id: string; season: string; episode: string }>;
}) {
  const { id, season, episode } = await params;
  return (
    <StreamTVShowView
      id={id}
      season={Number(season) || 1}
      episode={Number(episode) || 1}
    />
  );
}
