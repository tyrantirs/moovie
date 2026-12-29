'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface PageResult<T> {
  items: T[];
  totalPages: number;
}

export function useInfiniteCatalog<T>(
  fetchPage: (page: number) => Promise<PageResult<T>>,
  getKey: (item: T) => string | number,
) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const requestId = useRef(0);
  const inFlight = useRef(false);

  const loadFirstPage = useCallback(async (id = requestId.current) => {
    inFlight.current = true;
    setLoading(true);
    setError(false);
    setMoreError(false);
    try {
      const result = await fetchPage(1);
      if (id !== requestId.current) return;
      setItems(result.items);
      setPage(1);
      setTotalPages(result.totalPages);
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) {
        inFlight.current = false;
        setLoading(false);
      }
    }
  }, [fetchPage]);

  useEffect(() => {
    const id = ++requestId.current;
    inFlight.current = false;
    setItems([]);
    setPage(0);
    setTotalPages(1);
    void loadFirstPage(id);
    return () => {
      if (requestId.current === id) requestId.current += 1;
    };
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (inFlight.current || page < 1 || page >= totalPages) return;
    const id = requestId.current;
    const nextPage = page + 1;
    inFlight.current = true;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const result = await fetchPage(nextPage);
      if (id !== requestId.current) return;
      setItems((current) => {
        const seen = new Set(current.map(getKey));
        return [...current, ...result.items.filter((item) => {
          const key = getKey(item);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })];
      });
      setPage(nextPage);
      setTotalPages(result.totalPages);
    } catch {
      if (id === requestId.current) setMoreError(true);
    } finally {
      if (id === requestId.current) {
        inFlight.current = false;
        setLoadingMore(false);
      }
    }
  }, [fetchPage, getKey, page, totalPages]);

  return {
    items,
    loading,
    loadingMore,
    error,
    moreError,
    hasMore: page > 0 && page < totalPages,
    loadFirstPage: () => loadFirstPage(),
    loadMore,
  };
}
