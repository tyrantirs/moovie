'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { StreamFrame } from '@/components/player/StreamFrame';
import { WatchSuggestions, type WatchSuggestionItem } from '@/components/player/WatchSuggestions';
import { PlayerSourceControls, type EmbedPlayerProvider } from '@/components/player/PlayerSourceControls';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import {
  fetchMovie,
  fetchMovieCollection,
  fetchMovieKeywords,
  fetchMoviesByKeywords,
  fetchMovieCredits,
  fetchPersonMovieCredits,
  fetchRecommendedMovies,
  fetchSimilarMovies,
} from '@/lib/api/movies';
import { fetchHighlightMovies } from '@/lib/api/highlights';
import {
  buildStreamUrl,
  buildVidgoldEmbedUrl,
  buildVidmarioEmbedUrl,
  buildVidriftEmbedUrl,
  getPreferredStreamData,
  movieServers,
} from '@/lib/stream';
import { getResumeTimestamp } from '@/lib/progress';
import { rankRecentRecommendations } from '@/lib/recommendations';
import { addViewedItem } from '@/lib/history';
import { useMiniPlayer } from '@/context/MiniPlayerContext';
import type { Movie, MovieDetails } from '@/types/tmdb';

export function StreamMovieView({ id }: { id: string }) {
  const { setStream } = useMiniPlayer();
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [serverIndex, setServerIndex] = useState(0);
  const [sourceMode, setSourceMode] = useState<'direct' | 'embed'>('direct');
  const [directServer, setDirectServer] = useState<'arceus' | 'giratina'>('arceus');
  const [embedProvider, setEmbedProvider] = useState<EmbedPlayerProvider>('vidgold');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [suggestions, setSuggestions] = useState<WatchSuggestionItem[]>([]);
  const [suggestionPage, setSuggestionPage] = useState(1);
  const [suggestionsHasMore, setSuggestionsHasMore] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const suggestionRequest = useRef(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    const request = ++suggestionRequest.current;
    setSuggestions([]);
    setSuggestionsHasMore(false);
    setSuggestionPage(1);
    try {
      const data = await fetchMovie(id);
      setMovie(data);
      const collectionId = data.belongs_to_collection?.id ?? null;
      void Promise.all([
        collectionId ? fetchMovieCollection(collectionId).catch(() => ({ parts: [] })) : Promise.resolve({ parts: [] }),
        fetchRecommendedMovies(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
        fetchSimilarMovies(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
        fetchMovieCredits(id).catch(() => ({ id: Number(id), cast: [], crew: [] })),
        fetchMovieKeywords(id).catch(() => ({ keywords: [] })),
        fetchHighlightMovies('new').catch(() => []),
      ]).then(async ([collection, recommendations, similar, credits, keywords, recent]) => {
        const director = credits.crew.find((person) => person.job === 'Director');
        const directorMovies = director
          ? await fetchPersonMovieCredits(director.id).then((result) => result.crew.filter((item) => item.job === 'Director')).catch(() => [])
          : [];
        const keywordMovies = await fetchMoviesByKeywords(keywords.keywords.slice(0, 12).map((keyword) => keyword.id)).catch(() => []);
        if (request !== suggestionRequest.current) return;
        setSuggestionPage(1);
        setSuggestionsHasMore(similar.total_pages > 1);
        const collectionParts = collection.parts.filter((item) => item.id !== Number(id));
        const newestFirst = (items: Movie[]) => [...items].sort((a, b) =>
          (b.release_date || '').localeCompare(a.release_date || '')
        );
        const groups: Array<[string, Movie[]]> = [
          ['Same series', collectionParts],
          ['TMDB picks', recommendations.results.filter((item) => item.id !== Number(id))],
          ['Same director', directorMovies.filter((item) => item.id !== Number(id))],
          ['Shared themes', keywordMovies.filter((item) => item.id !== Number(id))],
          ['Similar movies', rankRecentRecommendations(similar.results || []).filter((item) => item.id !== Number(id))],
          ['Recently in theaters', recent.filter((item) => item.id !== Number(id))],
        ];
        const seen = new Set<number>();
        const ordered = groups.flatMap(([section, items]) => newestFirst(items)
          .filter((item) => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          })
          .map((item) => ({ item, section })));
        setSuggestions(ordered.map(({ item, section }) => ({
          id: item.id,
          title: item.title,
          posterPath: item.poster_path,
          year: item.release_date?.slice(0, 4),
          href: `/stream/movie/${item.id}`,
          section,
        })));
      }).catch(() => {
        if (request === suggestionRequest.current) setSuggestions([]);
      });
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
    setSuggestionsLoading(true);
    try {
      const nextPage = suggestionPage + 1;
      const { results, total_pages } = await fetchSimilarMovies(id, nextPage);
      if (request !== suggestionRequest.current) return;
      setSuggestions((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...rankRecentRecommendations((results || []).filter((item) => item.id !== Number(id) && !seen.has(item.id))).map((item) => ({
          id: item.id,
          title: item.title,
          posterPath: item.poster_path,
          year: item.release_date?.slice(0, 4),
          href: `/stream/movie/${item.id}`,
          section: 'Similar movies',
        }))];
      });
      setSuggestionPage(nextPage);
      setSuggestionsHasMore(nextPage < total_pages);
    } catch {
      if (request === suggestionRequest.current) setSuggestionsHasMore(false);
    } finally {
      if (request === suggestionRequest.current) setSuggestionsLoading(false);
    }
  }, [id, suggestionPage, suggestionsHasMore, suggestionsLoading]);

  useEffect(() => {
    load();
  }, [load]);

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
              <div className="stream-page__player-column">
                {sourceMode === 'direct' ? (
                  <StreamFrame
                    key={directServer}
                    embedUrl={embedUrl}
                    title={movie.title}
                    backdropPath={movie.backdrop_path}
                    posterPath={movie.poster_path}
                    mediaId={movie.id}
                    mediaType="movie"
                    preferredServer={directServer}
                    releaseYear={movie.release_date?.slice(0, 4)}
                    backHref={`/movie/${id}`}
                  />
                ) : (
                  <div className="stream-page__external-frame">
                    <iframe className="stream-frame__external-iframe" src={externalEmbedUrl} title={`${movie.title} on ${embedProvider === 'vidgold' ? 'Vidgold' : embedProvider === 'vidrift' ? 'Vidrift' : 'VidMario'}`} allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                  </div>
                )}
                <PlayerSourceControls mode={sourceMode} directServer={directServer} embedProvider={embedProvider} onModeChange={setSourceMode} onDirectServerChange={setDirectServer} onEmbedProviderChange={setEmbedProvider} />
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
      <SiteFooter />
    </>
  );
}
