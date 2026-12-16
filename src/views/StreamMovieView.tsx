'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { StreamFrame } from '@/components/player/StreamFrame';
import { ServerAccordion } from '@/components/player/ServerAccordion';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchMovie } from '@/lib/api/movies';
import {
  buildStreamUrl,
  getPreferredStreamData,
  movieServers,
  savePreferredServer,
} from '@/lib/stream';
import { getResumeTimestamp } from '@/lib/progress';
import { addViewedItem } from '@/lib/history';
import { useMiniPlayer } from '@/context/MiniPlayerContext';
import type { MovieDetails } from '@/types/tmdb';

export function StreamMovieView({ id }: { id: string }) {
  const { setStream } = useMiniPlayer();
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [serverIndex, setServerIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchMovie(id);
      setMovie(data);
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

            <div className="container-lm stream-page__stack">
              <header className="stream-page__header">
                <span className="eyebrow">Now Screening</span>
                <h1 className="display">{movie.title}</h1>
                {movie.tagline && <p>{movie.tagline}</p>}
              </header>

              <ServerAccordion
                servers={movieServers}
                activeIndex={serverIndex}
                onSelect={(idx) => {
                  setServerIndex(idx);
                  savePreferredServer(id, idx, 'movie');
                }}
              />

              <CommentsSection mediaId={movie.id} mediaType="movie" />
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
