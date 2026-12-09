'use client';

import React from 'react';
import { Chip } from '@/components/primitives';
import type { Genre } from '@/types/tmdb';

interface GenreChipsProps {
  genres: Genre[];
  value: number[];
  onChange: (next: number[]) => void;
  label?: string;
  showClear?: boolean;
  loading?: boolean;
}

export function GenreChips({
  genres,
  value = [],
  onChange,
  label = 'Genres',
  showClear = true,
  loading = false,
}: GenreChipsProps) {
  const toggle = (id: number) => {
    const next = value.includes(id) ? value.filter((g) => g !== id) : [...value, id];
    onChange(next);
  };

  return (
    <div className={`genre-chips ${loading ? 'genre-chips--loading' : ''}`}>
      {label && (
        <header className="genre-chips__head">
          <p className="eyebrow genre-chips__label">{label}</p>
          {showClear && value.length > 0 && (
            <button
              type="button"
              className="genre-chips__clear"
              onClick={() => onChange([])}
              aria-label="Clear selected genres"
            >
              Clear
              <svg
                viewBox="0 0 24 24"
                width="11"
                height="11"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </header>
      )}

      <ul className="genre-chips__list" role="list">
        {genres.map((g) => (
          <li key={g.id}>
            <Chip
              active={value.includes(g.id)}
              size="sm"
              onToggle={() => toggle(g.id)}
            >
              {g.name}
            </Chip>
          </li>
        ))}
      </ul>

      {!genres.length && !loading && (
        <p className="genre-chips__empty meta">No genres filed yet.</p>
      )}
    </div>
  );
}
