'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { StreamFrame } from '@/components/player/StreamFrame';
import { WatchSuggestions, type WatchSuggestionItem } from '@/components/player/WatchSuggestions';
import { PlayerSourceControls, type DirectPlayerServer, type EmbedPlayerProvider } from '@/components/player/PlayerSourceControls';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchMovie, fetchMovieCollection, fetchMovieCredits, fetchPersonMovieCredits, fetchRecommendedMovies, fetchSimilarMovies } from '@/lib/api/movies';
import { rankRecentRecommendations } from '@/lib/recommendations';
import {
  buildStreamUrl,
  buildVidgoldEmbedUrl,
  buildVidmarioEmbedUrl,
  buildVidriftEmbedUrl,
  getPreferredStreamData,
  movieServers,
  prefetchPartnerStream,
} from '@/lib/stream';
import { getResumeTimestamp } from '@/lib/progress';
import { addViewedItem } from '@/lib/history';
import { useMiniPlayer } from '@/context/MiniPlayerContext';
import { useToast } from '@/context/ToastContext';
import type { Movie, MovieDetails } from '@/types/tmdb';

export function StreamMovieView({ id }: { id: string }) {
  const { setStream } = useMiniPlayer();
  const { addToast } = useToast();
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [serverIndex, setServerIndex] = useState(0);
  const [sourceMode, setSourceMode] = useState<'direct' | 'embed'>('direct');
  const [directServer, setDirectServer] = useState<DirectPlayerServer>('arceus');
  const userChoseServerRef = useRef(false);
  const [playingServer, setPlayingServer] = useState<DirectPlayerServer | null>(null);
  const [embedProvider, setEmbedProvider] = useState<EmbedPlayerProvider>('vidgold');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [suggestions, setSuggestions] = useState<WatchSuggestionItem[]>([]);
  const [suggestionsHasMore, setSuggestionsHasMore] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const suggestionPage = useRef(1);
  const suggestionRequest = useRef(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    const request = ++suggestionRequest.current;
    setSuggestions([]);
    setSuggestionsHasMore(false);
    suggestionPage.current = 1;
    try {
      const data = await fetchMovie(id);
      setMovie(data);
      void Promise.all([
        data.belongs_to_collection ? fetchMovieCollection(data.belongs_to_collection.id).catch(() => ({ parts: [] })) : Promise.resolve({ parts: [] }),
        fetchRecommendedMovies(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
        fetchSimilarMovies(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
        fetchMovieCredits(id).catch(() => ({ id: Number(id), cast: [], crew: [] })),
      ]).then(async ([collection, recommended, similar, credits]) => {
        const director = credits.crew.find((person) => person.job === 'Director');
        const directorMovies = director ? await fetchPersonMovieCredits(director.id).then((result) => result.crew.filter((item) => item.job === 'Director')).catch(() => []) : [];
        if (request !== suggestionRequest.current) return;
        setSuggestionsHasMore(similar.total_pages > 1);
        const groups: Array<[string, Movie[]]> = [
          ['Same series', collection.parts.filter((item) => item.id !== Number(id))],
          ['TMDB picks', recommended.results.filter((item) => item.id !== Number(id))],
          ['Same director', directorMovies.filter((item) => item.id !== Number(id))],
          ['Similar movies', rankRecentRecommendations(similar.results).filter((item) => item.id !== Number(id))],
        ];
        const seen = new Set<number>();
        setSuggestions(groups.flatMap(([section, items]) => [...items]
          .sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''))
          .filter((item) => { if (seen.has(item.id)) return false; seen.add(item.id); return true; })
          .map((item) => ({ id: item.id, title: item.title, posterPath: item.poster_path, year: item.release_date?.slice(0, 4), href: `/stream/movie/${item.id}`, section }))));
      }).catch(() => { if (request === suggestionRequest.current) setSuggestions([]); });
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
    const request = suggestionRequest.current;
    const nextPage = suggestionPage.current + 1;
    setSuggestionsLoading(true);
    try {
      const result = await fetchSimilarMovies(id, nextPage);
      if (request !== suggestionRequest.current) return;
      setSuggestions((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...rankRecentRecommendations(result.results).filter((item) => item.id !== Number(id) && !seen.has(item.id)).map((item) => ({ id: item.id, title: item.title, posterPath: item.poster_path, year: item.release_date?.slice(0, 4), href: `/stream/movie/${item.id}`, section: 'Similar movies' }))];
      });
      suggestionPage.current = nextPage;
      setSuggestionsHasMore(nextPage < result.total_pages);
    } catch { /* Keep current suggestions available. */ } finally { setSuggestionsLoading(false); }
  }, [id, suggestionsHasMore, suggestionsLoading]);

  useEffect(() => {
    load();
  }, [load]);

  // Fetch the stream in parallel with the title details so the player does
  // not wait for a second round trip before it can start.
  useEffect(() => {
    prefetchPartnerStream(id, 'movie');
  }, [id]);

  const resume = getResumeTimestamp(id, 'movie');
  const embedUrl = buildStreamUrl(id, 'movie', serverIndex, 1, 1, resume || undefined);
  const externalEmbedUrl = embedProvider === 'vidgold'
    ? buildVidgoldEmbedUrl(id, 'movie')
    : embedProvider === 'vidrift'
      ? buildVidriftEmbedUrl(id, 'movie')
      : buildVidmarioEmbedUrl(id, 'movie');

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
    <div className="stream-page-shell">
      <SiteHeader />
      <main id="main" className="stream-page">
        <div className="container-lm stream-page__bar">
          <Link href={`/movie/${id}`} className="stream-page__back">
            <ArrowLeftLongIcon size={16} />
            <span>Back to film</span>
          </Link>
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
              <div className="stream-page__player-column">
                {sourceMode === 'direct' ? (
                  <StreamFrame
                    key={directServer}
                    embedUrl={embedUrl}
                    title={movie.title}
                    backdropPath={movie.backdrop_path}
                    posterPath={movie.poster_path}
                    mediaId={movie.id}
                    imdbId={movie.imdb_id}
                    mediaType="movie"
                    preferredServer={directServer}
                    explicitServer={userChoseServerRef.current}
                    isAnime={movie.original_language === 'ja' && movie.genres.some((g) => g.id === 16)}
                    releaseYear={movie.release_date?.slice(0, 4)}
                    backHref={`/movie/${id}`}
                    onActiveServerChange={setPlayingServer}
                    onUnavailable={() => {
                      setEmbedProvider('vidgold');
                      setSourceMode('embed');
                      addToast('Direct servers unavailable — switched to Vidgold.', 'info');
                    }}
                  />
                ) : (
                  <div className="stream-page__external-frame">
                    <iframe className="stream-frame__external-iframe" src={externalEmbedUrl} title={`${movie.title} on ${embedProvider === 'vidgold' ? 'Vidgold' : embedProvider === 'vidrift' ? 'Vidrift' : 'VidMario'}`} allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                  </div>
                )}
                <PlayerSourceControls mode={sourceMode} directServer={directServer} embedProvider={embedProvider} onModeChange={setSourceMode} onDirectServerChange={(server) => { userChoseServerRef.current = true; setDirectServer(server); }} onEmbedProviderChange={setEmbedProvider} playingServer={playingServer} />
              </div>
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
    </div>
  );
}
