'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { BillboardHero } from '@/components/hero/BillboardHero';
import { SpotlightModule } from '@/components/hero/SpotlightModule';
import { ContinueShelf } from '@/components/rails/ContinueShelf';
import { TopTenRail } from '@/components/rails/TopTenRail';
import { CuratedRail } from '@/components/rails/CuratedRail';
import { UpcomingRail } from '@/components/rails/UpcomingRail';
import { MixedRail, type MixedItem } from '@/components/rails/MixedRail';
import { Rail } from '@/components/rails/Rail';
import { CollectionTile } from '@/components/cards/CollectionTile';
import { Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchHighlightMovies } from '@/lib/api/highlights';
import { fetchDiscoverMovies } from '@/lib/api/movies';
import { fetchDiscoverShows, fetchNewShows, fetchOnTheAirShows } from '@/lib/api/tv';
import { fetchTopActors } from '@/lib/api/actors';
import { primeGenres } from '@/lib/genres';
import { useSettings } from '@/context/SettingsContext';
import type { Actor, Movie, TVShowType } from '@/types/tmdb';

const IMAGE_BASE = process.env.NEXT_PUBLIC_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/';

// Regional rails walk the vote-count floor down until the rail fills:
// small national catalogues (e.g. Pakistan: 1 movie at >=100 votes,
// 42 at >=5) would otherwise render nearly empty with global floors.
async function fetchRegionalRail<T>(
  buildUrl: (floor: number) => string,
  floors: number[],
  fetchPage: (url: string) => Promise<{ results?: T[] }>,
  minResults = 6,
): Promise<T[]> {
  let best: T[] = [];
  for (const floor of floors) {
    const result = await fetchPage(buildUrl(floor)).catch(() => null);
    const items = result?.results ?? [];
    if (items.length > best.length) best = items;
    if (items.length >= minResults) break;
  }
  return best;
}

export function HomeView({ initialFeatured }: { initialFeatured: Movie[] }) {
  const { settings } = useSettings();
  const region = settings.region;
  const [loading, setLoading] = useState(initialFeatured.length === 0);
  const [error, setError] = useState(false);
  const [featured, setFeatured] = useState<Movie[]>(initialFeatured);
  const [popular, setPopular] = useState<Movie[]>([]);
  const [nowPlaying, setNowPlaying] = useState<Movie[]>([]);
  const [shows, setShows] = useState<TVShowType[]>([]);
  const [onTheAir, setOnTheAir] = useState<TVShowType[]>([]);
  const [actors, setActors] = useState<Actor[]>([]);
  const [topRated, setTopRated] = useState<Movie[]>([]);

  const loadAll = useCallback(async () => {
    if (initialFeatured.length === 0 || region) setLoading(true);
    setError(false);
    void primeGenres().catch(() => undefined);

    // With a region selected, hero/rails switch to that country's
    // catalogue (TMDB trending endpoints have no origin filter, so
    // discover-by-origin-country substitutes for them).
    const todayIso = new Date().toISOString().slice(0, 10);
    const featuredRequest = initialFeatured.length > 0 && !region
      ? Promise.resolve()
      : (region
          ? fetchRegionalRail<Movie>(
              (floor) => `https://api.themoviedb.org/3/discover/movie?with_origin_country=${region}&sort_by=popularity.desc&vote_count.gte=${floor}&page=1`,
              [100, 50, 20, 5],
              fetchDiscoverMovies,
            )
          : fetchHighlightMovies('featured'))
          .then((items) => {
            setFeatured(items);
            setLoading(false);
          })
          .catch(() => {
            setError(true);
            setLoading(false);
          });

    if (region) {
      void fetchRegionalRail<Movie>(
        (floor) => `https://api.themoviedb.org/3/discover/movie?with_origin_country=${region}&sort_by=popularity.desc&vote_count.gte=${floor}&page=1`,
        [50, 20, 5],
        fetchDiscoverMovies,
      ).then(setPopular).catch(() => undefined);
      void fetchRegionalRail<Movie>(
        (floor) => `https://api.themoviedb.org/3/discover/movie?with_origin_country=${region}&primary_release_date.lte=${todayIso}&sort_by=primary_release_date.desc&vote_count.gte=${floor}&page=1`,
        [20, 5, 0],
        fetchDiscoverMovies,
      ).then(setNowPlaying).catch(() => undefined);
      void fetchRegionalRail<TVShowType>(
        (floor) => `https://api.themoviedb.org/3/discover/tv?with_origin_country=${region}&sort_by=popularity.desc&vote_count.gte=${floor}&page=1`,
        [30, 10, 3],
        fetchDiscoverShows,
      ).then(setShows).catch(() => undefined);
      void fetchRegionalRail<TVShowType>(
        (floor) => `https://api.themoviedb.org/3/discover/tv?with_origin_country=${region}&with_status=0&sort_by=first_air_date.desc&vote_count.gte=${floor}&page=1`,
        [30, 10, 3],
        fetchDiscoverShows,
      ).then(setOnTheAir).catch(() => undefined);
    } else {
      void fetchHighlightMovies('popular').then(setPopular).catch(() => undefined);
      void fetchHighlightMovies('new').then(setNowPlaying).catch(() => undefined);
      void fetchNewShows().then(setShows).catch(() => undefined);
      void fetchOnTheAirShows().then(setOnTheAir).catch(() => undefined);
    }
    void fetchTopActors().then((result) => setActors(result.results ?? [])).catch(() => undefined);
    if (region) {
      void fetchRegionalRail<Movie>(
        (floor) => `https://api.themoviedb.org/3/discover/movie?sort_by=vote_average.desc&vote_count.gte=${floor}&page=1&with_origin_country=${region}`,
        [1500, 300, 50, 5],
        fetchDiscoverMovies,
      ).then(setTopRated).catch(() => undefined);
    } else {
      void fetchDiscoverMovies(
        `https://api.themoviedb.org/3/discover/movie?sort_by=vote_average.desc&vote_count.gte=1500&page=1`
      ).then((result) => setTopRated(result.results ?? [])).catch(() => undefined);
    }
    await featuredRequest;
  }, [initialFeatured, region]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const hero = featured[0];
  const spotlight = topRated[0] || popular[2] || featured[2];

  const mixedItems: MixedItem[] = [
    ...actors.slice(0, 6).map((a) => ({
      kind: 'person' as const,
      id: a.id,
      name: a.name,
      profilePath: a.profile_path,
      department: a.known_for_department,
    })),
    ...nowPlaying.slice(0, 8).map((m) => ({
      kind: 'movie' as const,
      id: m.id,
      title: m.title,
      posterPath: m.poster_path,
      rating: m.vote_average,
      releaseDate: m.release_date,
      genreIds: m.genre_ids,
      adult: m.adult,
    })),
  ];

  return (
    <>
      <SiteHeader />
      <main id="main">
        {loading ? (
          <div className="container-lm home-skeleton">
            <Skeleton height={480} block />
            <Skeleton height={240} block />
          </div>
        ) : error ? (
          <ErrorState onRetry={loadAll} />
        ) : (
          <>
            {hero && (
              <BillboardHero
                id={hero.id}
                type="movie"
                title={hero.title}
                overview={hero.overview}
                backdropPath={hero.backdrop_path}
                posterPath={hero.poster_path}
                rating={hero.vote_average}
                releaseDate={hero.release_date}
                genreIds={hero.genre_ids}
                adult={hero.adult}
                eyebrow="Now Screening"
              />
            )}

            <div className="home-shelves">
              <ContinueShelf />

              {featured.length > 0 && (
                <TopTenRail
                  items={featured.map((m) => ({
                    id: m.id,
                    title: m.title,
                    posterPath: m.poster_path,
                    type: 'movie',
                  }))}
                  moreTo="/movies?list=top-ten"
                />
              )}

              {popular.length > 0 && (
                <div className="home-popular-desktop-only">
                  <CuratedRail
                    title="Popular Films"
                    eyebrow="Box Office"
                    items={popular.map((m) => ({
                      id: m.id,
                      title: m.title,
                      posterPath: m.poster_path,
                      rating: m.vote_average,
                      releaseDate: m.release_date,
                      genreIds: m.genre_ids,
                      adult: m.adult,
                      type: 'movie',
                    }))}
                    moreTo="/movies"
                  />
                </div>
              )}

              {spotlight && (
                <div className="home-feature-desktop-only">
                  <SpotlightModule
                    id={spotlight.id}
                    type="movie"
                    title={spotlight.title}
                    eyebrow="The Feature"
                    overview={spotlight.overview}
                    backdropPath={spotlight.backdrop_path}
                    posterPath={spotlight.poster_path}
                    rating={spotlight.vote_average}
                    releaseDate={spotlight.release_date}
                  />
                </div>
              )}

              {shows.length > 0 && (
                <CuratedRail
                  title="Trending Series"
                  eyebrow="Small Screen"
                  defaultType="tv"
                  items={shows.map((s) => ({
                    id: s.id,
                    title: s.name,
                    posterPath: s.poster_path,
                    rating: s.vote_average,
                    releaseDate: s.first_air_date || s.release_date,
                    genreIds: s.genre_ids,
                    adult: s.adult,
                    type: 'tv',
                  }))}
                  moreTo="/tv-shows?list=trending"
                />
              )}

              {onTheAir.length > 0 && (
                <UpcomingRail
                  items={onTheAir.slice(0, 10).map((s) => ({
                    id: s.id,
                    title: s.name,
                    backdropPath: s.backdrop_path,
                    posterPath: s.poster_path,
                    rating: s.vote_average,
                    releaseDate: s.first_air_date,
                    type: 'tv',
                  }))}
                  moreTo="/tv-shows?list=airing-week"
                />
              )}

              {mixedItems.length > 0 && (
                <div className="home-in-focus-desktop-only">
                  <MixedRail
                    title="Faces & New Releases"
                    eyebrow="In Focus"
                    items={mixedItems}
                    moreTo="/actors"
                  />
                </div>
              )}

              <Rail title="Curated Hubs" eyebrow="Departments" density="collection">
                <CollectionTile
                  to="/movies"
                  eyebrow="Cinema"
                  title="Feature Films"
                  description="Explore the full film catalogue by genre, era, and score."
                  imageUrl={popular[1]?.backdrop_path ? `${IMAGE_BASE}w780${popular[1].backdrop_path}` : ''}
                />
                <CollectionTile
                  to="/tv-shows"
                  eyebrow="Television"
                  title="Series & Miniseries"
                  description="Ongoing dramas, limited runs, and returning favourites."
                  imageUrl={shows[0]?.backdrop_path ? `${IMAGE_BASE}w780${shows[0].backdrop_path}` : ''}
                  tint="rgba(201, 167, 106, 0.3)"
                />
                <CollectionTile
                  to="/anime"
                  eyebrow="Animation"
                  title="Anime"
                  description="Japanese animation series and films, from classics to simulcasts."
                  imageUrl={shows[1]?.backdrop_path ? `${IMAGE_BASE}w780${shows[1].backdrop_path}` : popular[0]?.backdrop_path ? `${IMAGE_BASE}w780${popular[0].backdrop_path}` : ''}
                  tint="rgba(107, 163, 104, 0.28)"
                />
                <CollectionTile
                  to="/watchlist"
                  eyebrow="Personal"
                  title="Your Watchlist"
                  description="Saved titles and films you have queued for tonight."
                  imageUrl={nowPlaying[0]?.backdrop_path ? `${IMAGE_BASE}w780${nowPlaying[0].backdrop_path}` : ''}
                  tint="rgba(255, 90, 31, 0.35)"
                />
              </Rail>
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
