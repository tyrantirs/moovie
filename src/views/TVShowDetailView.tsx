'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { TitleMasthead } from '@/components/detail/TitleMasthead';
import { MetaBar } from '@/components/detail/MetaBar';
import { DropCapSynopsis } from '@/components/detail/DropCapSynopsis';
import { StatsBlock } from '@/components/detail/StatsBlock';
import { SeasonTabs } from '@/components/detail/SeasonTabs';
import { CastGrid } from '@/components/detail/CastGrid';
import { ReviewsPullQuote, type ReviewEntry } from '@/components/detail/ReviewsPullQuote';
import { TrailerDialog } from '@/components/detail/TrailerDialog';
import { CuratedRail } from '@/components/rails/CuratedRail';
import { Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import {
  fetchSimilarTvShows,
  fetchTvShow,
  fetchTvShowCredits,
  fetchTvShowReviews,
} from '@/lib/api/tv';
import { useWatchlist } from '@/context/WatchlistContext';
import { rankRecentRecommendations } from '@/lib/recommendations';
import type { Cast, TVShowDetails, TVShowType } from '@/types/tmdb';

export function TVShowDetailView({ id }: { id: string }) {
  const { isInWatchlist, toggleWatchlistItem } = useWatchlist();
  const [show, setShow] = useState<TVShowDetails | null>(null);
  const [casts, setCasts] = useState<Cast[]>([]);
  const [similar, setSimilar] = useState<TVShowType[]>([]);
  const [reviews, setReviews] = useState<ReviewEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const loadSequence = useRef(0);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    setError(false);
    setShow(null);
    const supportingData = Promise.all([
      fetchTvShowCredits(id).catch(() => ({ id: 0, cast: [], crew: [] })),
      fetchSimilarTvShows(id).catch(() => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      fetchTvShowReviews(id).catch(() => []),
    ]);
    try {
      const s = await fetchTvShow(id);
      if (sequence !== loadSequence.current) return;
      setShow(s);
      setLoading(false);
      const [cred, sim, rev] = await supportingData;
      if (sequence !== loadSequence.current) return;
      setCasts(cred.cast ?? []);
      setSimilar(rankRecentRecommendations(sim.results ?? []).slice(0, 12));
      setReviews(rev.slice(0, 4));
    } catch {
      if (sequence === loadSequence.current) setError(true);
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const year = show?.first_air_date ? new Date(show.first_air_date).getFullYear() : null;
  const creators = show?.created_by?.map((c) => c.name).join(', ');

  return (
    <>
      <SiteHeader />
      <main id="main">
        {loading ? (
          <div className="container-lm home-skeleton">
            <Skeleton height={440} block />
            <Skeleton height={180} block />
          </div>
        ) : error || !show ? (
          <ErrorState onRetry={load} />
        ) : (
          <>
            <TitleMasthead
              id={show.id}
              type="tv"
              title={show.name}
              tagline={show.tagline}
              backdropPath={show.backdrop_path}
              posterPath={show.poster_path}
              eyebrow="Series"
              year={year}
              rating={show.vote_average}
              genres={show.genres.map((g) => g.name)}
              playRoute={`/stream/tv-show/${show.id}/season/1/episode/1`}
              inWatchlist={isInWatchlist(show.id, 'tv')}
              onTrailer={() => setTrailerOpen(true)}
              onToggleWatchlist={() =>
                toggleWatchlistItem({
                  id: show.id,
                  title: show.name,
                  image: show.poster_path,
                  rating: show.vote_average,
                  categories: show.genres.map((g) => g.id),
                  adult: false,
                  type: 'tv',
                })
              }
            />

            <div className="container-lm detail-body">
              <MetaBar
                items={[
                  { label: 'Created by', value: creators },
                  { label: 'First Aired', value: show.first_air_date },
                  { label: 'Seasons', value: show.number_of_seasons },
                  { label: 'Episodes', value: show.number_of_episodes },
                  { label: 'Status', value: show.status },
                  { label: 'Network', value: show.networks?.[0]?.name },
                ]}
              />

              <div className="detail-body__two-col">
                <DropCapSynopsis body={show.overview} />
                <StatsBlock
                  stats={[
                    {
                      label: 'Score',
                      value: show.vote_average > 0 ? show.vote_average.toFixed(1) : null,
                      suffix: '/ 10',
                      hint: `${show.vote_count.toLocaleString()} votes`,
                      accent: true,
                    },
                    { label: 'Seasons', value: show.number_of_seasons },
                    { label: 'Episodes', value: show.number_of_episodes },
                  ]}
                />
              </div>

              <SeasonTabs showId={show.id} seasons={show.seasons} />
              <CastGrid casts={casts} />
              <ReviewsPullQuote reviews={reviews} />
            </div>

            {similar.length > 0 && (
              <div style={{ paddingBottom: 'var(--s-10)' }}>
                <CuratedRail
                  title="Similar Series"
                  eyebrow="Related"
                  defaultType="tv"
                  items={similar.map((s) => ({
                    id: s.id,
                    title: s.name,
                    posterPath: s.poster_path,
                    rating: s.vote_average,
                    releaseDate: s.first_air_date || s.release_date,
                    genreIds: s.genre_ids,
                    adult: s.adult,
                    type: 'tv',
                  }))}
                />
              </div>
            )}

            <TrailerDialog
              open={trailerOpen}
              onClose={() => setTrailerOpen(false)}
              id={show.id}
              type="tv"
              title={show.name}
            />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
