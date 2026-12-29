'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/components/primitives';

export function InfiniteScrollLoader({
  hasMore,
  loading,
  error = false,
  onLoadMore,
  onRetry,
}: {
  hasMore: boolean;
  loading: boolean;
  error?: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const target = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasMore || loading || error || !target.current || typeof IntersectionObserver === 'undefined') return;
    const node = target.current;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        onLoadMore();
      }
    }, { rootMargin: '320px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [error, hasMore, loading, onLoadMore]);

  if (error) {
    return (
      <div className="catalog__infinite-status" role="status">
        <span>Couldn’t load more results.</span>
        <Button variant="outline" size="sm" onClick={onRetry}>Retry</Button>
      </div>
    );
  }
  if (loading) return <div className="catalog__infinite-status" role="status" aria-live="polite">Loading more…</div>;
  if (!hasMore) return null;
  return <div ref={target} className="catalog__infinite-sentinel" aria-hidden="true" />;
}
