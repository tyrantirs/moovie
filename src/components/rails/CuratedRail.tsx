import React from 'react';
import { Rail } from './Rail';
import { PosterCard } from '@/components/cards/PosterCard';

export interface CuratedItem {
  id: number | string;
  title: string;
  posterPath: string | null;
  rating?: number;
  releaseDate?: string;
  genreIds?: number[];
  adult?: boolean;
  type?: 'movie' | 'tv';
}

interface CuratedRailProps {
  items: CuratedItem[];
  title: string;
  eyebrow?: string;
  description?: string;
  moreTo?: string;
  defaultType?: 'movie' | 'tv';
}

export function CuratedRail({
  items,
  title,
  eyebrow = '',
  description = '',
  moreTo,
  defaultType = 'movie',
}: CuratedRailProps) {
  return (
    <Rail
      title={title}
      eyebrow={eyebrow}
      description={description}
      moreTo={moreTo}
      density="poster"
    >
      {items.map((item) => (
        <PosterCard
          key={`curated-${item.type ?? defaultType}-${item.id}`}
          id={item.id}
          type={item.type ?? defaultType}
          title={item.title}
          posterPath={item.posterPath}
          rating={item.rating}
          releaseDate={item.releaseDate}
          genreIds={item.genreIds ?? []}
          adult={item.adult ?? false}
        />
      ))}
    </Rail>
  );
}
