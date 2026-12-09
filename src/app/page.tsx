import type { Metadata } from 'next';
import { HomeView } from '@/views/HomeView';

export const metadata: Metadata = {
  title: 'Home',
};

export default function HomePage() {
  return <HomeView />;
}
