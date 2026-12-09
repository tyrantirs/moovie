'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { MetaBar } from '@/components/detail/MetaBar';
import { CuratedRail } from '@/components/rails/CuratedRail';
import { Skeleton } from '@/components/primitives';
import { ErrorState } from '@/components/feedback/ErrorState';
import { fetchActorDetails, fetchCombinedCredits } from '@/lib/api/actors';
import { EMPTY_ACTOR_IMAGE, getWebImage } from '@/lib/image';
import { primeGenres } from '@/lib/genres';
import type { ActorDetails, Movie, TVShowType } from '@/types/tmdb';

export function ActorDetailView({ id }: { id: string }) {
  const [actor, setActor] = useState<ActorDetails | null>(null);
  const [credits, setCredits] = useState<(Movie | TVShowType)[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [details, comb] = await Promise.all([
        fetchActorDetails(id),
        fetchCombinedCredits(id).catch(() => ({ cast: [], crew: [] })),
        primeGenres(),
      ]);
      setActor(details);
      const unique = new Map<string, Movie | TVShowType>();
      for (const item of comb.cast ?? []) {
        const key = `${item.media_type || 'movie'}-${item.id}`;
        if (!unique.has(key)) unique.set(key, item);
      }
      setCredits(
        [...unique.values()].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      );
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <SiteHeader />
      <main id="main">
        {loading ? (
          <div className="container-lm home-skeleton">
            <Skeleton height={380} block />
          </div>
        ) : error || !actor ? (
          <ErrorState onRetry={load} />
        ) : (
          <>
            <section className="container-lm actor-hero">
              <div className="actor-hero__portrait">
                <img
                  src={
                    actor.profile_path
                      ? getWebImage(actor.profile_path, 'large')
                      : EMPTY_ACTOR_IMAGE
                  }
                  alt={actor.name}
                />
              </div>

              <div>
                <p className="eyebrow actor-hero__eyebrow">
                  {actor.known_for_department || 'Talent'}
                </p>
                <h1 className="actor-hero__name display">{actor.name}</h1>

                <MetaBar
                  items={[
                    { label: 'Born', value: actor.birthday },
                    { label: 'Death', value: actor.deathday },
                    { label: 'Place of Birth', value: actor.place_of_birth },
                    { label: 'Department', value: actor.known_for_department },
                  ]}
                />

                {actor.biography && (
                  <p className="actor-hero__bio" style={{ marginTop: 'var(--s-5)' }}>
                    {actor.biography}
                  </p>
                )}
              </div>
            </section>

            {credits.length > 0 && (
              <div style={{ paddingBottom: 'var(--s-10)' }}>
                <CuratedRail
                  title="Known For"
                  eyebrow="Filmography"
                  items={credits.slice(0, 24).map((c) => {
                    const isTv = c.media_type === 'tv' || 'name' in c;
                    return {
                      id: c.id,
                      type: isTv ? 'tv' : 'movie',
                      title: 'title' in c ? c.title : c.name,
                      posterPath: c.poster_path,
                      rating: c.vote_average,
                      releaseDate:
                        ('first_air_date' in c && c.first_air_date) || c.release_date,
                      genreIds: c.genre_ids,
                      adult: c.adult,
                    };
                  })}
                />
              </div>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
