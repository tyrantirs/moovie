import type { Metadata } from 'next';
import { AnimeView } from '@/views/AnimeView';

export const metadata: Metadata = {
  title: 'Anime',
  description: 'Japanese animation series and films — browse the anime catalogue on Moovie.',
};

export default function AnimePage() {
  return <AnimeView />;
}
