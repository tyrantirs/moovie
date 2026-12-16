import type { Metadata } from 'next';
import { WatchTogetherView } from '@/views/WatchTogetherView';

export const metadata: Metadata = {
  title: 'Watch Together',
};

export default function WatchTogetherPage() {
  return <WatchTogetherView />;
}
