import React from 'react';
import { PersonCard } from '@/components/cards/PersonCard';
import type { Cast } from '@/types/tmdb';

interface CastGridProps {
  casts?: Cast[];
  title?: string;
  eyebrow?: string;
  description?: string;
  limit?: number;
}

export function CastGrid({
  casts = [],
  title = 'The Cast',
  eyebrow = 'Players',
  description = '',
  limit = 12,
}: CastGridProps) {
  const visibleCasts = [...casts]
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, limit);

  if (visibleCasts.length === 0) return null;

  return (
    <section className="cast-grid" aria-label={title}>
      <header className="cast-grid__head">
        {eyebrow && <p className="eyebrow cast-grid__eyebrow">{eyebrow}</p>}
        <h2 className="cast-grid__title display">{title}</h2>
        {description && <p className="cast-grid__desc">{description}</p>}
      </header>

      <ul className="cast-grid__list" role="list">
        {visibleCasts.map((c) => (
          <li key={c.id} className="cast-grid__item">
            <PersonCard
              id={c.id}
              name={c.name}
              profilePath={c.profile_path}
              role={c.character}
              department={c.known_for_department || ''}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
