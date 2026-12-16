'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { StreamFrame } from '@/components/player/StreamFrame';
import { ServerAccordion } from '@/components/player/ServerAccordion';
import { EpisodeNavigator } from '@/components/player/EpisodeNavigator';
import { UpNextDrawer } from '@/components/player/UpNextDrawer';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Button, Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchTvShow, fetchTvShowBySeason } from '@/lib/api/tv';
import {
  buildStreamUrl,
  getPreferredStreamData,
  saveLastWatchedMetaData,
  savePreferredServer,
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
  const router = useRouter();
  const { setStream } = useMiniPlayer();
  const [show, setShow] = useState<TVShowDetails | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [serverIndex, setServerIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingEps, setLoadingEps] = useState(false);
  const [error, setError] = useState(false);

  const loadShow = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchTvShow(id);
      setShow(data);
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
      const res = await fetchTvShowBySeason(id, season);
      setEpisodes(res.episodes ?? []);
    } catch {
      setEpisodes([]);
    } finally {
      setLoadingEps(false);
    }
  }, [id, season]);

  useEffect(() => {
    loadShow();
  }, [loadShow]);

  useEffect(() => {
    loadSeason();
    saveLastWatchedMetaData(id, 'tv', { season, episode });
  }, [id, season, episode, loadSeason]);

  const resume = getResumeTimestamp(id, 'tv', season, episode);
  const embedUrl = buildStreamUrl(id, 'tv', serverIndex, season, episode, resume || undefined);

  useEffect(() => {
    if (!show) return;
    setStream({
      mediaId: id,
      mediaType: 'tv',
      title: show.name,
      embedUrl,
      posterPath: show.poster_path,
      backdropPath: show.backdrop_path,
      season,
      episode,
      returnHref: `/stream/tv-show/${id}/season/${season}/episode/${episode}`,
    });
  }, [show, id, season, episode, embedUrl, setStream]);

  const goTo = (s: number, e: number) => {
    router.push(`/stream/tv-show/${id}/season/${s}/episode/${e}`);
  };

  const currentEp = episodes.find((e) => e.episode_number === episode);
  const canPrev = episode > 1;
  const canNext = episode < episodes.length;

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
            to={`/watch-together?type=tv&id=${id}&season=${season}&episode=${episode}`}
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
            <StreamFrame
              embedUrl={embedUrl}
              title={`${show.name} S${season}E${episode}`}
              backdropPath={show.backdrop_path}
              posterPath={show.poster_path}
              mediaId={show.id}
              mediaType="tv"
              season={season}
              episode={episode}
              backHref={`/tv-show/${id}`}
              canNextEpisode={canNext}
              onNextEpisode={() => canNext && goTo(season, episode + 1)}
            />

            <div className="container-lm stream-page__stack">
              <header className="stream-page__header">
                <span className="eyebrow">
                  Season {season} · Episode {String(episode).padStart(2, '0')}
                </span>
                <h1 className="display">{show.name}</h1>
                {currentEp && <p>{currentEp.name}</p>}
              </header>

              <ServerAccordion
                servers={tvServers}
                activeIndex={serverIndex}
                onSelect={(idx) => {
                  setServerIndex(idx);
                  savePreferredServer(id, idx, 'tv');
                }}
              />

              <EpisodeNavigator
                seasons={show.seasons}
                currentSeason={season}
                currentEpisode={episode}
                episodes={episodes}
                loading={loadingEps}
                onSeasonChange={(s) => goTo(s, 1)}
                onSelectEpisode={(e) => goTo(season, e)}
                onPrevious={() => canPrev && goTo(season, episode - 1)}
                onNext={() => canNext && goTo(season, episode + 1)}
                canGoPrevious={canPrev}
                canGoNext={canNext}
              />

              <CommentsSection
                mediaId={show.id}
                mediaType="tv"
                season={season}
                episode={episode}
              />
            </div>

            <UpNextDrawer
              episodes={episodes}
              currentSeason={season}
              currentEpisode={episode}
              onSelectEpisode={(e) => goTo(season, e)}
            />
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
