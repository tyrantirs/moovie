'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { StreamFrame } from '@/components/player/StreamFrame';
import { WatchSuggestions, type WatchSuggestionItem } from '@/components/player/WatchSuggestions';
import { PlayerSourceControls, type DirectPlayerServer, type EmbedPlayerProvider } from '@/components/player/PlayerSourceControls';
import { EpisodeNavigator } from '@/components/player/EpisodeNavigator';
import { CommentsSection } from '@/components/player/CommentsSection';
import { ArrowLeftLongIcon } from '@/components/svg/Icons';
import { Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchSimilarTvShows, fetchTvShow, fetchTvShowBySeason } from '@/lib/api/tv';
import { rankRecentRecommendations } from '@/lib/recommendations';
import {
  buildStreamUrl,
  buildVidgoldEmbedUrl,
  buildVidmarioEmbedUrl,
  buildVidriftEmbedUrl,
  getPreferredStreamData,
  prefetchPartnerStream,
  saveLastWatchedMetaData,
  tvServers,
} from '@/lib/stream';
import { getResumeTimestamp } from '@/lib/progress';
import { addViewedItem } from '@/lib/history';
import { useMiniPlayer } from '@/context/MiniPlayerContext';
import { useToast } from '@/context/ToastContext';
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
  const { addToast } = useToast();
  const [activeSeason, setActiveSeason] = useState(season);
  const [episodeListSeason, setEpisodeListSeason] = useState(season);
  const [activeEpisode, setActiveEpisode] = useState(episode);
  const [show, setShow] = useState<TVShowDetails | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episodesSeason, setEpisodesSeason] = useState(season);
  const [serverIndex, setServerIndex] = useState(0);
  const [sourceMode, setSourceMode] = useState<'direct' | 'embed'>('direct');
  const [directServer, setDirectServer] = useState<DirectPlayerServer>('arceus');
  const userChoseServerRef = useRef(false);
  const [playingServer, setPlayingServer] = useState<DirectPlayerServer | null>(null);
  const [embedProvider, setEmbedProvider] = useState<EmbedPlayerProvider>('vidgold');
  const [loading, setLoading] = useState(true);
  const [loadingEps, setLoadingEps] = useState(false);
  const [error, setError] = useState(false);
  const [suggestions, setSuggestions] = useState<WatchSuggestionItem[]>([]);
  const [suggestionsHasMore, setSuggestionsHasMore] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const suggestionPage = useRef(1);
  const suggestionRequest = useRef(0);
  const seasonRequest = useRef(0);
  const advancingNextRef = useRef(false);

  useEffect(() => {
    setActiveSeason(season);
    setActiveEpisode(episode);
    setEpisodeListSeason(season);
  }, [id, season, episode]);

  const loadShow = useCallback(async () => {
    setLoading(true);
    setError(false);
    const request = ++suggestionRequest.current;
    setSuggestions([]);
    setSuggestionsHasMore(false);
    suggestionPage.current = 1;
    try {
      const data = await fetchTvShow(id);
      setShow(data);
      void fetchSimilarTvShows(id).then(({ results, total_pages }) => {
        if (request !== suggestionRequest.current) return;
        setSuggestionsHasMore(total_pages > 1);
        setSuggestions(rankRecentRecommendations(results).filter((item) => item.id !== Number(id)).map((item) => ({ id: item.id, title: item.name, posterPath: item.poster_path, year: item.first_air_date?.slice(0, 4), href: `/stream/tv-show/${item.id}/season/1/episode/1`, section: 'Similar series' })));
      }).catch(() => { if (request === suggestionRequest.current) setSuggestions([]); });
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

  const loadMoreSuggestions = useCallback(async () => {
    if (suggestionsLoading || !suggestionsHasMore) return;
    const request = suggestionRequest.current;
    const nextPage = suggestionPage.current + 1;
    setSuggestionsLoading(true);
    try {
      const result = await fetchSimilarTvShows(id, nextPage);
      if (request !== suggestionRequest.current) return;
      setSuggestions((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...rankRecentRecommendations(result.results).filter((item) => item.id !== Number(id) && !seen.has(item.id)).map((item) => ({ id: item.id, title: item.name, posterPath: item.poster_path, year: item.first_air_date?.slice(0, 4), href: `/stream/tv-show/${item.id}/season/1/episode/1`, section: 'Similar series' }))];
      });
      suggestionPage.current = nextPage;
      setSuggestionsHasMore(nextPage < result.total_pages);
    } catch { /* Keep current suggestions available. */ } finally { setSuggestionsLoading(false); }
  }, [id, suggestionsHasMore, suggestionsLoading]);

  const loadSeason = useCallback(async () => {
    const request = ++seasonRequest.current;
    const requestedSeason = episodeListSeason;
    setEpisodesSeason(requestedSeason);
    setEpisodes([]);
    setLoadingEps(true);
    try {
      const res = await fetchTvShowBySeason(id, requestedSeason);
      if (request !== seasonRequest.current) return;
      setEpisodes(res.episodes ?? []);
    } catch {
      if (request !== seasonRequest.current) return;
      setEpisodes([]);
    } finally {
      if (request === seasonRequest.current) setLoadingEps(false);
    }
  }, [id, episodeListSeason]);

  useEffect(() => {
    loadShow();
  }, [loadShow]);

  // Warm the stream API while the show details and episode list load.
  useEffect(() => {
    prefetchPartnerStream(id, 'tv', season, episode);
  }, [id, season, episode]);

  useEffect(() => {
    loadSeason();
  }, [loadSeason]);

  useEffect(() => {
    saveLastWatchedMetaData(id, 'tv', { season: activeSeason, episode: activeEpisode });
  }, [id, activeSeason, activeEpisode]);

  const resume = getResumeTimestamp(id, 'tv', activeSeason, activeEpisode);
  const embedUrl = buildStreamUrl(id, 'tv', serverIndex, activeSeason, activeEpisode, resume || undefined);
  const externalEmbedUrl = embedProvider === 'vidgold'
    ? buildVidgoldEmbedUrl(id, 'tv', activeSeason, activeEpisode)
    : embedProvider === 'vidrift'
      ? buildVidriftEmbedUrl(id, 'tv', activeSeason, activeEpisode)
      : buildVidmarioEmbedUrl(id, 'tv', activeSeason, activeEpisode);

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

  const goTo = useCallback((s: number, e: number) => {
    setActiveSeason(s);
    setActiveEpisode(e);
    window.history.replaceState(null, '', `/stream/tv-show/${id}/season/${s}/episode/${e}`);
  }, [id]);

  const episodesForActiveSeason = episodesSeason === activeSeason
    ? [...episodes].sort((a, b) => a.episode_number - b.episode_number)
    : null;
  const currentSeasonMeta = show?.seasons.find((item) => item.season_number === activeSeason);
  const nextSeasons = (show?.seasons ?? [])
    .filter((item) => item.season_number > activeSeason && item.season_number > 0 && item.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);

  const goToNextEpisode = useCallback(async () => {
    if (advancingNextRef.current) return;
    advancingNextRef.current = true;
    try {
      let seasonEpisodes = episodesSeason === activeSeason
        ? [...episodes].sort((a, b) => a.episode_number - b.episode_number)
        : [];
      if (seasonEpisodes.length === 0) {
        try {
          const res = await fetchTvShowBySeason(id, activeSeason);
          seasonEpisodes = [...(res.episodes ?? [])].sort((a, b) => a.episode_number - b.episode_number);
        } catch {
          seasonEpisodes = [];
        }
      }

      const nextInSeason = seasonEpisodes.find((ep) => ep.episode_number > activeEpisode);
      if (nextInSeason) {
        goTo(activeSeason, nextInSeason.episode_number);
        return;
      }

      if (seasonEpisodes.length === 0 && currentSeasonMeta && activeEpisode < currentSeasonMeta.episode_count) {
        goTo(activeSeason, activeEpisode + 1);
        return;
      }

      const nextSeason = nextSeasons[0];
      if (!nextSeason) return;

      let firstEpisodeNumber = 1;
      try {
        const res = await fetchTvShowBySeason(id, nextSeason.season_number);
        const firstEpisode = [...(res.episodes ?? [])].sort((a, b) => a.episode_number - b.episode_number)[0];
        if (firstEpisode && Number.isFinite(firstEpisode.episode_number)) {
          firstEpisodeNumber = firstEpisode.episode_number;
        }
      } catch {
        // Fall back to episode 1 if season details cannot be loaded.
      }
      setEpisodeListSeason(nextSeason.season_number);
      goTo(nextSeason.season_number, firstEpisodeNumber);
    } finally {
      advancingNextRef.current = false;
    }
  }, [activeEpisode, activeSeason, currentSeasonMeta, episodes, episodesSeason, goTo, id, nextSeasons]);

  const currentEp = episodesForActiveSeason?.find((e) => e.episode_number === activeEpisode);
  const canPrev = activeEpisode > 1;
  const hasNextInSeason = episodesForActiveSeason && episodesForActiveSeason.length > 0
    ? episodesForActiveSeason.some((ep) => ep.episode_number > activeEpisode)
    : Boolean(currentSeasonMeta && currentSeasonMeta.episode_count > activeEpisode);
  const canNext = hasNextInSeason || nextSeasons.length > 0;

  return (
    <div className="stream-page-shell">
      <SiteHeader />
      <main id="main" className="stream-page">
        <div className="container-lm stream-page__bar">
          <Link href={`/tv-show/${id}`} className="stream-page__back">
            <ArrowLeftLongIcon size={16} />
            <span>Back to series</span>
          </Link>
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
              <div className="stream-page__player-column">
                {sourceMode === 'direct' ? (
                  <StreamFrame
                    key={`${directServer}-${activeSeason}-${activeEpisode}`}
                    embedUrl={embedUrl}
                    title={`${show.name} S${activeSeason}E${activeEpisode}`}
                    backdropPath={show.backdrop_path}
                    posterPath={show.poster_path}
                    mediaId={show.id}
                    imdbId={show.external_ids?.imdb_id || undefined}
                    mediaType="tv"
                    preferredServer={directServer}
                    explicitServer={userChoseServerRef.current}
                    isAnime={show.original_language === 'ja' && show.genres.some((g) => g.id === 16)}
                    season={activeSeason}
                    episode={activeEpisode}
                    backHref={`/tv-show/${id}`}
                    canNextEpisode={canNext}
                    onNextEpisode={() => { if (canNext) void goToNextEpisode(); }}
                    seasons={show.seasons}
                    episodes={episodes}
                    episodesLoading={loadingEps}
                    onSeasonChange={setEpisodeListSeason}
                    onSelectEpisode={(nextEpisode) => goTo(episodeListSeason, nextEpisode)}
                    onActiveServerChange={setPlayingServer}
                    onUnavailable={() => {
                      setEmbedProvider('vidgold');
                      setSourceMode('embed');
                      addToast('Direct servers unavailable — switched to Vidgold.', 'info');
                    }}
                  />
                ) : (
                  <div className="stream-page__external-frame">
                    <iframe className="stream-frame__external-iframe" src={externalEmbedUrl} title={`${show.name} S${activeSeason}E${activeEpisode} on ${embedProvider === 'vidgold' ? 'Vidgold' : embedProvider === 'vidrift' ? 'Vidrift' : 'VidMario'}`} allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                  </div>
                )}
                <PlayerSourceControls mode={sourceMode} directServer={directServer} embedProvider={embedProvider} onModeChange={setSourceMode} onDirectServerChange={(server) => { userChoseServerRef.current = true; setDirectServer(server); }} onEmbedProviderChange={setEmbedProvider} playingServer={playingServer} />
                <div className="stream-page__episode-mobile">
                  <EpisodeNavigator
                    seasons={show.seasons}
                    currentSeason={activeSeason}
                    currentEpisode={activeEpisode}
                    episodes={episodes}
                    loading={loadingEps}
                    onSeasonChange={setEpisodeListSeason}
                    onSelectEpisode={(e) => goTo(episodeListSeason, e)}
                    onPrevious={() => canPrev && goTo(activeSeason, activeEpisode - 1)}
                    onNext={() => { if (canNext) void goToNextEpisode(); }}
                    canGoPrevious={canPrev}
                    canGoNext={canNext}
                  />
                </div>
              </div>
              <WatchSuggestions items={suggestions} hasMore={suggestionsHasMore} loadingMore={suggestionsLoading} onLoadMore={loadMoreSuggestions} />
            </div>

            <div className="container-lm stream-page__stack">
              <header className="stream-page__header">
                <span className="eyebrow">
                  Season {activeSeason} · Episode {String(activeEpisode).padStart(2, '0')}
                </span>
                <h1 className="display">{show.name}</h1>
                {currentEp && <p>{currentEp.name}</p>}
              </header>

              <div className="stream-page__episode-desktop">
                <EpisodeNavigator
                  seasons={show.seasons}
                  currentSeason={activeSeason}
                  currentEpisode={activeEpisode}
                  episodes={episodes}
                  loading={loadingEps}
                  onSeasonChange={setEpisodeListSeason}
                  onSelectEpisode={(e) => goTo(episodeListSeason, e)}
                  onPrevious={() => canPrev && goTo(activeSeason, activeEpisode - 1)}
                  onNext={() => { if (canNext) void goToNextEpisode(); }}
                  canGoPrevious={canPrev}
                  canGoNext={canNext}
                />
              </div>

              <CommentsSection
                mediaId={show.id}
                mediaType="tv"
                season={activeSeason}
                episode={activeEpisode}
              />
            </div>

          </>
        )}
      </main>
    </div>
  );
}
