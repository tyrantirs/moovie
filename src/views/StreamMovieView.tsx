'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { StreamFrame } from '@/components/player/StreamFrame';
import { WatchSuggestions, type WatchSuggestionItem } from '@/components/player/WatchSuggestions';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchMovie, fetchSimilarMovies } from '@/lib/api/movies';
import {
  buildStreamUrl,
  getPreferredStreamData,
  movieServers,
} from '@/lib/stream';
import { getResumeTimestamp } from '@/lib/progress';
import { rankRecentRecommendations } from '@/lib/recommendations';
import { addViewedItem } from '@/lib/history';
import { useMiniPlayer } from '@/context/MiniPlayerContext';
import type { MovieDetails } from '@/types/tmdb';

export function StreamMovieView({ id }: { id: string }) {
  const { setStream } = useMiniPlayer();
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [serverIndex, setServerIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [suggestions, setSuggestions] = useState<WatchSuggestionItem[]>([]);
  const [suggestionPage, setSuggestionPage] = useState(1);
  const [suggestionsHasMore, setSuggestionsHasMore] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchMovie(id);
      setMovie(data);
      void fetchSimilarMovies(id).then(({ results, total_pages }) => {
        setSuggestionPage(1);
        setSuggestionsHasMore(total_pages > 1);
        setSuggestions(rankRecentRecommendations(results || []).map((item) => ({
          id: item.id,
          title: item.title,
          posterPath: item.poster_path,
          year: item.release_date?.slice(0, 4),
          href: `/stream/movie/${item.id}`,
        })));
      }).catch(() => setSuggestions([]));
      const saved = getPreferredStreamData(id, 'movie');
      const idx = saved?.serverIndex ?? 0;
      setServerIndex(idx >= 0 && idx < movieServers.length ? idx : 0);
      addViewedItem({
        id: data.id,
        title: data.title,
        image: data.backdrop_path || data.poster_path,
        rating: data.vote_average,
        categories: data.genres.map((g) => g.id),
        adult: data.adult,
        type: 'movie',
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadMoreSuggestions = useCallback(async () => {
    if (suggestionsLoading || !suggestionsHasMore) return;
    setSuggestionsLoading(true);
    try {
      const nextPage = suggestionPage + 1;
      const { results, total_pages } = await fetchSimilarMovies(id, nextPage);
      setSuggestions((current) => [...current, ...rankRecentRecommendations(results || []).map((item) => ({
        id: item.id,
        title: item.title,
        posterPath: item.poster_path,
        year: item.release_date?.slice(0, 4),
        href: `/stream/movie/${item.id}`,
      }))]);
      setSuggestionPage(nextPage);
      setSuggestionsHasMore(nextPage < total_pages);
    } catch {
      setSuggestionsHasMore(false);
    } finally {
      setSuggestionsLoading(false);
    }
  }, [id, suggestionPage, suggestionsHasMore, suggestionsLoading]);

  useEffect(() => {
    load();
  }, [load]);

  const resume = getResumeTimestamp(id, 'movie');
  const embedUrl = buildStreamUrl(id, 'movie', serverIndex, 1, 1, resume || undefined);

  useEffect(() => {
    if (!movie) return;
    setStream({
      mediaId: id,
      mediaType: 'movie',
      title: movie.title,
      embedUrl,
      posterPath: movie.poster_path,
      backdropPath: movie.backdrop_path,
      returnHref: `/stream/movie/${id}`,
    });
  }, [movie, id, embedUrl, setStream]);

  return (
    <>
      <SiteHeader />
      <main id="main" className="stream-page">
        <div className="container-lm stream-page__bar">
          <Link href={`/movie/${id}`} className="stream-page__back">
            <ArrowLeftLongIcon size={16} />
            <span>Back to film</span>
          </Link>
          <Button
            variant="outline"
            size="sm"
            to={`/watch-together?type=movie&id=${id}`}
          >
            Watch Together
          </Button>
        </div>

        {loading ? (
          <div className="container-lm" style={{ paddingTop: 'var(--s-5)' }}>
            <Skeleton height={480} block />
          </div>
        ) : error || !movie ? (
          <ErrorState onRetry={load} />
        ) : (
          <>
            <div className="container-lm stream-page__watch-layout">
              <StreamFrame
                embedUrl={embedUrl}
                title={movie.title}
                backdropPath={movie.backdrop_path}
                posterPath={movie.poster_path}
                mediaId={movie.id}
                mediaType="movie"
                releaseYear={movie.release_date?.slice(0, 4)}
                backHref={`/movie/${id}`}
              />
              <WatchSuggestions items={suggestions} hasMore={suggestionsHasMore} loadingMore={suggestionsLoading} onLoadMore={loadMoreSuggestions} />
            </div>

            <div className="container-lm stream-page__stack">
              <header className="stream-page__header">
                <span className="eyebrow">Now Screening</span>
                <h1 className="display">{movie.title}</h1>
                {movie.tagline && <p>{movie.tagline}</p>}
              </header>

              <CommentsSection mediaId={movie.id} mediaType="movie" />
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
