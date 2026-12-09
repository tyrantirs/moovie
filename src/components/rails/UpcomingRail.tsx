import React from 'react';
import { Rail } from './Rail';
import { KeyartTile } from '@/components/cards/KeyartTile';

export interface UpcomingItem {
  id: number | string;
  title: string;
  backdropPath: string | null;
  posterPath?: string | null;
  rating?: number;
  releaseDate?: string;
  tag?: string;
  type?: 'movie' | 'tv';
}

interface UpcomingRailProps {
  items: UpcomingItem[];
  title?: string;
  eyebrow?: string;
  description?: string;
  moreTo?: string;
  defaultType?: 'movie' | 'tv';
}

function airLabel(item: UpcomingItem): string {
  if (!item.releaseDate) return '';
  const d = new Date(item.releaseDate);
  const diffDays = Math.round((d.getTime() - Date.now()) / 86400000);
  if (diffDays <= 0) return 'Airing now';
  if (diffDays === 1) return 'Airs tomorrow';
  if (diffDays < 7) return `Airs in ${diffDays} days`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function UpcomingRail({
  items,
  title = 'Airing this week',
  eyebrow = 'On the schedule',
  description = '',
  moreTo,
  defaultType = 'tv',
}: UpcomingRailProps) {
  return (
    <Rail
      title={title}
      eyebrow={eyebrow}
      description={description}
      moreTo={moreTo}
      density="keyart"
    >
      {items.map((item) => (
        <KeyartTile
          key={`up-${item.type ?? defaultType}-${item.id}`}
          id={item.id}
          type={item.type ?? defaultType}
          title={item.title}
          backdropPath={item.backdropPath}
          posterPath={item.posterPath}
          rating={item.rating ?? 0}
          releaseDate={item.releaseDate ?? ''}
          eyebrow={item.tag ?? airLabel(item)}
        />
      ))}
    </Rail>
  );
}
