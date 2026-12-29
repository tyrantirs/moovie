'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { PosterCard } from '@/components/cards/PosterCard';
import { PersonCard } from '@/components/cards/PersonCard';
import { Skeleton, Tabs } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { InfiniteScrollLoader } from '@/components/catalog/InfiniteScrollLoader';
import { fetchMultiSearch, type MultiSearchResult } from '@/lib/api/search';
import { addSearchTerm } from '@/lib/history';
import { primeGenres } from '@/lib/genres';
import type { SearchMovie, SearchPerson, SearchShow } from '@/types/tmdb';

export function SearchView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const [tab, setTab] = useState('all');
  const [movies, setMovies] = useState<SearchMovie[]>([]);
  const [tv, setTv] = useState<SearchShow[]>([]);
  const [people, setPeople] = useState<SearchPerson[]>([]);
  const [anime, setAnime] = useState<MultiSearchResult['anime']>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const searchRequest = useRef(0);

  useEffect(() => {
    primeGenres();
  }, []);

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    const requestedTab = searchParams.get('tab');
    if (requestedTab === 'movies' || requestedTab === 'tv' || requestedTab === 'people' || requestedTab === 'anime') setTab(requestedTab);
    setPage(1);
  }, [searchParams]);

  const run = useCallback(async (q: string, p: number) => {
    const request = ++searchRequest.current;
    if (!q.trim()) {
      setMovies([]);
      setTv([]);
      setPeople([]);
      setAnime([]);
      setLoading(false);
      setLoadingMore(false);
      setError(false);
      return;
    }
    if (p === 1) setLoading(true);
    else setLoadingMore(true);
    setError(false);
    try {
      const res = await fetchMultiSearch(q.trim(), p);
      if (request !== searchRequest.current) return;
      setMovies((prev) => (p === 1 ? res.movies : [...prev, ...res.movies]));
      setTv((prev) => (p === 1 ? res.tv : [...prev, ...res.tv]));
      setPeople((prev) => (p === 1 ? res.people : [...prev, ...res.people]));
      setAnime((prev) => (p === 1 ? res.anime : [...prev, ...res.anime]));
      setTotalPages(res.total_pages);
    } catch {
      if (request === searchRequest.current) setError(true);
    } finally {
      if (request === searchRequest.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void run(query, page), query.trim() ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      searchRequest.current += 1;
    };
  }, [query, page, run]);

  const loadMore = () => {
    if (loading || loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setPage((current) => current + 1);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    addSearchTerm(query.trim());
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const totalCount = movies.length + tv.length + people.length;

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm catalog">
        <header className="catalog__head">
          <div>
            <p className="eyebrow catalog__eyebrow">The Index</p>
            <h1 className="catalog__title display">Search</h1>
          </div>

          <form onSubmit={onSubmit} className="catalog__search">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search movies, shows, anime, people…"
            />
          </form>
        </header>

        {query.trim() && (
          <div style={{ marginBottom: 'var(--s-6)' }}>
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { label: 'All', value: 'all', count: totalCount },
                { label: 'Movies', value: 'movies', count: movies.length },
                { label: 'Shows', value: 'tv', count: tv.length },
                { label: 'Anime', value: 'anime', count: anime.length },
                { label: 'People', value: 'people', count: people.length },
              ]}
            />
          </div>
        )}

        {loading && page === 1 ? (
          <div className="catalog__grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} shape="poster" />
            ))}
          </div>
        ) : error && page === 1 ? (
          <ErrorState onRetry={() => run(query, page)} />
        ) : !query.trim() ? (
          <div className="catalog__empty meta">Enter a title or person to search TMDB.</div>
        ) : totalCount === 0 ? (
          <div className="catalog__empty meta">No results found for &ldquo;{query}&rdquo;.</div>
        ) : (
          <>
            <div className="catalog__grid">
              {(tab === 'all' || tab === 'movies') &&
                movies.map((m) => (
                  <PosterCard
                    key={`m-${m.id}`}
                    id={m.id}
                    type="movie"
                    title={m.title || m.original_title || 'Untitled'}
                    posterPath={m.poster_path}
                    rating={m.vote_average}
                    releaseDate={m.release_date}
                    genreIds={m.genre_ids}
                    adult={m.adult}
                  />
                ))}
              {(tab === 'all' || tab === 'tv') &&
                tv.map((s) => (
                  <PosterCard
                    key={`t-${s.id}`}
                    id={s.id}
                    type="tv"
                    title={s.name || s.original_name || 'Untitled'}
                    posterPath={s.poster_path}
                    rating={s.vote_average}
                    releaseDate={s.first_air_date}
                    genreIds={s.genre_ids}
                  />
                ))}
              {tab === 'anime' &&
                anime.map(({ type, item }) => (
                  <PosterCard
                    key={`a-${type}-${item.id}`}
                    id={item.id}
                    type={type}
                    title={type === 'tv' ? (item as SearchShow).name || (item as SearchShow).original_name || 'Untitled' : (item as SearchMovie).title || (item as SearchMovie).original_title || 'Untitled'}
                    posterPath={item.poster_path}
                    rating={item.vote_average}
                    releaseDate={type === 'tv' ? (item as SearchShow).first_air_date : (item as SearchMovie).release_date}
                    genreIds={item.genre_ids}
                    adult={(item as SearchMovie).adult}
                  />
                ))}
              {(tab === 'all' || tab === 'people') &&
                people.map((p) => (
                  <PersonCard
                    key={`p-${p.id}`}
                    id={p.id}
                    name={p.name}
                    profilePath={p.profile_path}
                    department={p.known_for_department}
                  />
                ))}
            </div>

            {tab === 'anime' && anime.length === 0 && (
              <div className="catalog__empty meta">No anime matched &ldquo;{query}&rdquo;.</div>
            )}

            <InfiniteScrollLoader hasMore={page < totalPages} loading={loadingMore} error={error && page > 1} onLoadMore={loadMore} onRetry={() => void run(query, page)} />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
