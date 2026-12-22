'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { TitleMasthead } from '@/components/detail/TitleMasthead';
import { MetaBar } from '@/components/detail/MetaBar';
import { DropCapSynopsis } from '@/components/detail/DropCapSynopsis';
import { StatsBlock } from '@/components/detail/StatsBlock';
import { CastGrid } from '@/components/detail/CastGrid';
import { TrailerDialog } from '@/components/detail/TrailerDialog';
import { CuratedRail } from '@/components/rails/CuratedRail';
import { Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import {
  fetchMovie,
  fetchMovieCollection,
  fetchMovieCredits,
  fetchMovieKeywords,
  fetchMoviesByKeywords,
  fetchPersonMovieCredits,
  fetchRecommendedMovies,
  fetchSimilarMovies,
} from '@/lib/api/movies';
import { useWatchlist } from '@/context/WatchlistContext';
import { rankRecentRecommendations } from '@/lib/recommendations';
import type { Cast, Crew, Movie, MovieDetails } from '@/types/tmdb';

export function MovieDetailView({ id }: { id: string }) {
  const { isInWatchlist, toggleWatchlistItem } = useWatchlist();
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [casts, setCasts] = useState<Cast[]>([]);
  const [crew, setCrew] = useState<Crew[]>([]);
  const [similar, setSimilar] = useState<Movie[]>([]);
  const [mobileRelated, setMobileRelated] = useState<Array<{ title: string; items: Movie[] }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const loadSequence = useRef(0);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    setError(false);
    setMovie(null);
    setMobileRelated([]);
    const supportingData = Promise.all([
      fetchMovieCredits(id).catch(() => ({ id: 0, cast: [], crew: [] })),
      fetchSimilarMovies(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      fetchRecommendedMovies(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      fetchMovieKeywords(id).catch(() => ({ keywords: [] })),
    ]);
    try {
      const m = await fetchMovie(id);
      if (sequence !== loadSequence.current) return;
      setMovie(m);
      setLoading(false);
      const [cred, sim, recommendations, keywords] = await supportingData;
      if (sequence !== loadSequence.current) return;
      setCasts(cred.cast ?? []);
      setCrew(cred.crew ?? []);
      setSimilar(rankRecentRecommendations(sim.results ?? []).slice(0, 12));
      const director = cred.crew.find((person) => person.job === 'Director');
      const [collection, directorCredits, keywordMovies] = await Promise.all([
        m.belongs_to_collection ? fetchMovieCollection(m.belongs_to_collection.id).catch(() => ({ parts: [] })) : Promise.resolve({ parts: [] }),
        director ? fetchPersonMovieCredits(director.id).then((result) => result.crew.filter((item) => item.job === 'Director')).catch(() => []) : Promise.resolve([]),
        fetchMoviesByKeywords(keywords.keywords.slice(0, 12).map((item) => item.id)).catch(() => []),
      ]);
      if (sequence !== loadSequence.current) return;
      const currentId = Number(id);
      const newestFirst = (items: Movie[]) => [...items].filter((item) => item.id !== currentId).sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
      const groups: Array<{ title: string; items: Movie[] }> = [
        { title: 'From the same series', items: collection.parts },
        { title: 'TMDB picks', items: recommendations.results },
        { title: 'Same director', items: directorCredits },
        { title: 'Shared themes', items: keywordMovies },
        { title: 'Similar movies', items: rankRecentRecommendations(sim.results ?? []) },
      ];
      const seen = new Set<number>();
      setMobileRelated(groups.map((group) => ({
        title: group.title,
        items: newestFirst(group.items).filter((item) => {
          if (seen.has(item.id)) return false;
          seen.add(item.id);
          return true;
        }).slice(0, 12),
      })).filter((group) => group.items.length));
    } catch {
      if (sequence === loadSequence.current) setError(true);
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const director = crew.find((c) => c.job === 'Director')?.name;
  const year = movie?.release_date ? new Date(movie.release_date).getFullYear() : null;
  const runtimeLabel = movie?.runtime
    ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
    : null;
  const fmtMoney = (n?: number) => (n && n > 0 ? `$${(n / 1_000_000).toFixed(1)}M` : null);

  return (
    <>
      <SiteHeader />
      <main id="main">
        {loading ? (
          <div className="container-lm home-skeleton">
            <Skeleton height={440} block />
            <Skeleton height={180} block />
          </div>
        ) : error || !movie ? (
          <ErrorState onRetry={load} />
        ) : (
          <>
            <TitleMasthead
              id={movie.id}
              type="movie"
              title={movie.title}
              tagline={movie.tagline}
              backdropPath={movie.backdrop_path}
              posterPath={movie.poster_path}
              eyebrow="Feature Film"
              year={year}
              rating={movie.vote_average}
              genres={movie.genres.map((g) => g.name)}
              adult={movie.adult}
              playRoute={`/stream/movie/${movie.id}`}
              inWatchlist={isInWatchlist(movie.id, 'movie')}
              onTrailer={() => setTrailerOpen(true)}
              onToggleWatchlist={() =>
                toggleWatchlistItem({
                  id: movie.id,
                  title: movie.title,
                  image: movie.poster_path,
                  rating: movie.vote_average,
                  categories: movie.genres.map((g) => g.id),
                  adult: movie.adult,
                  type: 'movie',
                })
              }
            />

            <div className="container-lm detail-body">
              <MetaBar
                items={[
                  { label: 'Director', value: director },
                  { label: 'Release', value: movie.release_date },
                  { label: 'Runtime', value: runtimeLabel },
                  { label: 'Language', value: movie.original_language?.toUpperCase() },
                  { label: 'Status', value: movie.status },
                  {
                    label: 'Letterboxd',
                    value: 'View entry',
                    href: `https://letterboxd.com/tmdb/${movie.id}/`,
                  },
                ]}
              />

              <div className="detail-body__two-col">
                <DropCapSynopsis body={movie.overview} />
                <StatsBlock
                  stats={[
                    {
                      label: 'Score',
                      value: movie.vote_average > 0 ? movie.vote_average.toFixed(1) : null,
                      suffix: '/ 10',
                      hint: `${movie.vote_count.toLocaleString()} votes`,
                      accent: true,
                    },
                    { label: 'Budget', value: fmtMoney(movie.budget) },
                    { label: 'Box Office', value: fmtMoney(movie.revenue) },
                  ]}
                />
              </div>

              <CastGrid casts={casts} />
            </div>

            {similar.length > 0 && (
              <div className="detail-related-desktop" style={{ paddingBottom: 'var(--s-10)' }}>
                <CuratedRail
                  title="More like this"
                  eyebrow="Related"
                  items={similar.map((m) => ({
                    id: m.id,
                    title: m.title,
                    posterPath: m.poster_path,
                    rating: m.vote_average,
                    releaseDate: m.release_date,
                    genreIds: m.genre_ids,
                    adult: m.adult,
                    type: 'movie',
                  }))}
                />
              </div>
            )}
            {mobileRelated.length > 0 && (
              <div className="detail-related-mobile">
                {mobileRelated.map((group) => (
                  <CuratedRail
                    key={group.title}
                    title={group.title}
                    eyebrow="Related"
                    items={group.items.map((item) => ({
                      id: item.id,
                      title: item.title,
                      posterPath: item.poster_path,
                      rating: item.vote_average,
                      releaseDate: item.release_date,
                      genreIds: item.genre_ids,
                      adult: item.adult,
                      type: 'movie',
                    }))}
                  />
                ))}
              </div>
            )}

            <TrailerDialog
              open={trailerOpen}
              onClose={() => setTrailerOpen(false)}
              id={movie.id}
              type="movie"
              title={movie.title}
            />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
