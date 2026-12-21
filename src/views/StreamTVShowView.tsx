'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { StreamFrame } from '@/components/player/StreamFrame';
import { WatchSuggestions, type WatchSuggestionItem } from '@/components/player/WatchSuggestions';
import { EpisodeNavigator } from '@/components/player/EpisodeNavigator';
import { UpNextDrawer } from '@/components/player/UpNextDrawer';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchSimilarTvShows, fetchTvShow, fetchTvShowBySeason } from '@/lib/api/tv';
import {
  buildStreamUrl,
  getPreferredStreamData,
  saveLastWatchedMetaData,
  tvServers,
} from '@/lib/stream';
import { getResumeTimestamp } from '@/lib/progress';
import { addViewedItem } from '@/lib/history';
import { useMiniPlayer } from '@/context/MiniPlayerContext';
import type { Episode, TVShowDetails } from '@/types/tmdb';

export function StreamTVShowView({
  id,
  season,
  episode,
}: {
  id: string;
  season: number;
  episode: number;
}) {
  const { setStream } = useMiniPlayer();
  const [activeSeason, setActiveSeason] = useState(season);
  const [activeEpisode, setActiveEpisode] = useState(episode);
  const [show, setShow] = useState<TVShowDetails | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [serverIndex, setServerIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingEps, setLoadingEps] = useState(false);
  const [error, setError] = useState(false);
  const [suggestions, setSuggestions] = useState<WatchSuggestionItem[]>([]);

  useEffect(() => {
    setActiveSeason(season);
    setActiveEpisode(episode);
  }, [id, season, episode]);

  const loadShow = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchTvShow(id);
      setShow(data);
      void fetchSimilarTvShows(id).then(({ results }) => {
        setSuggestions((results || []).slice(0, 8).map((item) => ({
          id: item.id,
          title: item.name,
          posterPath: item.poster_path,
          year: item.first_air_date?.slice(0, 4),
          href: `/stream/tv-show/${item.id}/season/1/episode/1`,
        })));
      }).catch(() => setSuggestions([]));
      const saved = getPreferredStreamData(id, 'tv');
      const idx = saved?.serverIndex ?? 0;
      setServerIndex(idx >= 0 && idx < tvServers.length ? idx : 0);
      addViewedItem({
        id: data.id,
        title: data.name,
        image: data.backdrop_path || data.poster_path,
        rating: data.vote_average,
        categories: data.genres.map((g) => g.id),
        adult: false,
        type: 'tv',
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadSeason = useCallback(async () => {
    setLoadingEps(true);
    try {
      const res = await fetchTvShowBySeason(id, activeSeason);
      setEpisodes(res.episodes ?? []);
    } catch {
      setEpisodes([]);
    } finally {
      setLoadingEps(false);
    }
  }, [id, activeSeason]);

  useEffect(() => {
    loadShow();
  }, [loadShow]);

  useEffect(() => {
    loadSeason();
  }, [loadSeason]);

  useEffect(() => {
    saveLastWatchedMetaData(id, 'tv', { season: activeSeason, episode: activeEpisode });
  }, [id, activeSeason, activeEpisode]);

  const resume = getResumeTimestamp(id, 'tv', activeSeason, activeEpisode);
  const embedUrl = buildStreamUrl(id, 'tv', serverIndex, activeSeason, activeEpisode, resume || undefined);

  useEffect(() => {
    if (!show) return;
    setStream({
      mediaId: id,
      mediaType: 'tv',
      title: show.name,
      embedUrl,
      posterPath: show.poster_path,
      backdropPath: show.backdrop_path,
      season: activeSeason,
      episode: activeEpisode,
      returnHref: `/stream/tv-show/${id}/season/${activeSeason}/episode/${activeEpisode}`,
    });
  }, [show, id, activeSeason, activeEpisode, embedUrl, setStream]);

  const goTo = (s: number, e: number) => {
    setActiveSeason(s);
    setActiveEpisode(e);
    window.history.replaceState(null, '', `/stream/tv-show/${id}/season/${s}/episode/${e}`);
  };

  const currentEp = episodes.find((e) => e.episode_number === activeEpisode);
  const canPrev = activeEpisode > 1;
  const canNext = activeEpisode < episodes.length;

  return (
    <>
      <SiteHeader />
      <main id="main" className="stream-page">
        <div className="container-lm stream-page__bar">
          <Link href={`/tv-show/${id}`} className="stream-page__back">
            <ArrowLeftLongIcon size={16} />
            <span>Back to series</span>
          </Link>
          <Button
            variant="outline"
            size="sm"
            to={`/watch-together?type=tv&id=${id}&season=${activeSeason}&episode=${activeEpisode}`}
          >
            Watch Together
          </Button>
        </div>

        {loading ? (
          <div className="container-lm" style={{ paddingTop: 'var(--s-5)' }}>
            <Skeleton height={480} block />
          </div>
        ) : error || !show ? (
          <ErrorState onRetry={loadShow} />
        ) : (
          <>
            <div className="container-lm stream-page__watch-layout">
              <StreamFrame
                embedUrl={embedUrl}
                title={`${show.name} S${activeSeason}E${activeEpisode}`}
                backdropPath={show.backdrop_path}
                posterPath={show.poster_path}
                mediaId={show.id}
                mediaType="tv"
                season={activeSeason}
                episode={activeEpisode}
                backHref={`/tv-show/${id}`}
                canNextEpisode={canNext}
                onNextEpisode={() => canNext && goTo(activeSeason, activeEpisode + 1)}
                seasons={show.seasons}
                episodes={episodes}
                episodesLoading={loadingEps}
                onSeasonChange={(nextSeason) => goTo(nextSeason, 1)}
                onSelectEpisode={(nextEpisode) => goTo(activeSeason, nextEpisode)}
              />
              <WatchSuggestions items={suggestions} />
            </div>

            <div className="container-lm stream-page__stack">
              <header className="stream-page__header">
                <span className="eyebrow">
                  Season {activeSeason} · Episode {String(activeEpisode).padStart(2, '0')}
                </span>
                <h1 className="display">{show.name}</h1>
                {currentEp && <p>{currentEp.name}</p>}
              </header>

              <EpisodeNavigator
                seasons={show.seasons}
                currentSeason={activeSeason}
                currentEpisode={activeEpisode}
                episodes={episodes}
                loading={loadingEps}
                onSeasonChange={(s) => goTo(s, 1)}
                onSelectEpisode={(e) => goTo(activeSeason, e)}
                onPrevious={() => canPrev && goTo(activeSeason, activeEpisode - 1)}
                onNext={() => canNext && goTo(activeSeason, activeEpisode + 1)}
                canGoPrevious={canPrev}
                canGoNext={canNext}
              />

              <CommentsSection
                mediaId={show.id}
                mediaType="tv"
                season={activeSeason}
                episode={activeEpisode}
              />
            </div>

            <UpNextDrawer
              episodes={episodes}
              currentSeason={activeSeason}
              currentEpisode={activeEpisode}
              onSelectEpisode={(e) => goTo(activeSeason, e)}
            />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
