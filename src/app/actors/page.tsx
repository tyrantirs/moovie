import type { Metadata } from 'next';
import { ActorsView } from '@/views/ActorsView';

export const metadata: Metadata = {
  title: 'Actors',
};

export default function ActorsPage() {
  return <ActorsView />;
}
