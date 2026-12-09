import React from 'react';
import { Rail } from './Rail';
import { PosterCard } from '@/components/cards/PosterCard';
import { PersonCard } from '@/components/cards/PersonCard';

export type MixedItem =
  | {
      kind: 'movie' | 'tv';
      id: number | string;
      title: string;
      posterPath: string | null;
      rating?: number;
      releaseDate?: string;
      genreIds?: number[];
      adult?: boolean;
    }
  | {
      kind: 'person';
      id: number | string;
      name: string;
      profilePath?: string | null;
      role?: string;
      department?: string;
    };

interface MixedRailProps {
  items: MixedItem[];
  title: string;
  eyebrow?: string;
  description?: string;
  moreTo?: string;
}

export function MixedRail({
  items,
  title,
  eyebrow = '',
  description = '',
  moreTo,
}: MixedRailProps) {
  return (
    <Rail
      title={title}
      eyebrow={eyebrow}
      description={description}
      moreTo={moreTo}
      density="poster"
    >
      {items.map((item) =>
        item.kind === 'person' ? (
          <PersonCard
            key={`mx-person-${item.id}`}
            id={item.id}
            name={item.name}
            profilePath={item.profilePath ?? null}
            role={item.role ?? ''}
            department={item.department ?? ''}
          />
        ) : (
          <PosterCard
            key={`mx-${item.kind}-${item.id}`}
            id={item.id}
            type={item.kind}
            title={item.title}
            posterPath={item.posterPath}
            rating={item.rating ?? 0}
            releaseDate={item.releaseDate ?? ''}
            genreIds={item.genreIds ?? []}
            adult={item.adult ?? false}
          />
        )
      )}
    </Rail>
  );
}
