import { Skeleton } from '@/components/primitives';

export default function MovieLoading() {
  return (
    <main id="main">
      <div className="container-lm home-skeleton" aria-label="Loading movie details">
        <Skeleton height={440} block />
        <Skeleton height={180} block />
      </div>
    </main>
  );
}
