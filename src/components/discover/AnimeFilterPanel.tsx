'use client';

import React, { useState } from 'react';
import { GenreChips } from '@/components/discover/GenreChips';
import type { Genre } from '@/types/tmdb';

export const ANIME_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mahou Shoujo',
  'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Slice of Life', 'Sports', 'Supernatural', 'Thriller',
];

export const ANIME_FORMATS = [
  { value: 'all', label: 'All formats' },
  { value: 'TV', label: 'TV' },
  { value: 'TV_SHORT', label: 'TV Short' },
  { value: 'MOVIE', label: 'Movie' },
  { value: 'OVA', label: 'OVA' },
  { value: 'ONA', label: 'ONA' },
  { value: 'SPECIAL', label: 'Special' },
];

export const ANIME_SORTS = [
  { value: 'default', label: 'Tab default' },
  { value: 'POPULARITY_DESC', label: 'Most popular' },
  { value: 'SCORE_DESC', label: 'Highest rated' },
  { value: 'TRENDING_DESC', label: 'Trending' },
  { value: 'START_DATE_DESC', label: 'Newest first' },
  { value: 'START_DATE_ASC', label: 'Oldest first' },
];

export const ANIME_YEAR_RANGES: Record<string, { label: string; min?: number; max?: number }> = {
  all: { label: 'Any year' },
  '2020s': { label: '2020s', min: 2020, max: 2029 },
  '2010s': { label: '2010s', min: 2010, max: 2019 },
  '2000s': { label: '2000s', min: 2000, max: 2009 },
  '1990s': { label: '1990s', min: 1990, max: 1999 },
  classics: { label: 'Classics (before 1990)', min: 1950, max: 1989 },
};

export interface AnimeFilters {
  genres: string[];
  format: string;
  sort: string;
  year: string;
}

const genreOptions: Genre[] = ANIME_GENRES.map((name, i) => ({ id: i + 1, name }));

export function AnimeFilterPanel({
  filters,
  formatLocked = false,
  onChange,
  onReset,
}: {
  filters: AnimeFilters;
  formatLocked?: boolean;
  onChange: (next: AnimeFilters) => void;
  onReset: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const genreIds = filters.genres
    .map((name) => ANIME_GENRES.indexOf(name) + 1)
    .filter((id) => id > 0);
  const hasActiveFilters =
    filters.genres.length > 0 ||
    (!formatLocked && filters.format !== 'all') ||
    filters.sort !== 'default' ||
    filters.year !== 'all';
  const patch = (changes: Partial<AnimeFilters>) => onChange({ ...filters, ...changes });

  return (
    <aside className="filter-panel" aria-label="Anime filters">
      <header className="filter-panel__head">
        <p className="eyebrow filter-panel__eyebrow">Refine</p>
        <h2 className="filter-panel__title display">The filters</h2>
        {hasActiveFilters && (
          <button type="button" className="filter-panel__reset" onClick={onReset}>
            Reset all
          </button>
        )}
        <button
          type="button"
          className="filter-panel__mobile-toggle"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? 'Hide filters' : 'Show filters'}
        </button>
      </header>

      <div className={`filter-panel__body ${mobileOpen ? 'is-open' : ''}`}>
        <section className="filter-panel__section">
          <GenreChips
            genres={genreOptions}
            value={genreIds}
            label="Genres"
            onChange={(ids) => patch({ genres: ids.map((id) => ANIME_GENRES[id - 1]).filter(Boolean) })}
          />
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Format</p>
          </header>
          <select
            className="filter-panel__select"
            value={formatLocked ? 'MOVIE' : filters.format}
            disabled={formatLocked}
            onChange={(e) => patch({ format: e.target.value })}
            aria-label="Format"
          >
            {ANIME_FORMATS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Year</p>
          </header>
          <select
            className="filter-panel__select"
            value={filters.year}
            onChange={(e) => patch({ year: e.target.value })}
            aria-label="Year"
          >
            {Object.entries(ANIME_YEAR_RANGES).map(([value, range]) => (
              <option key={value} value={value}>{range.label}</option>
            ))}
          </select>
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Sort by</p>
          </header>
          <select
            className="filter-panel__select"
            value={filters.sort}
            onChange={(e) => patch({ sort: e.target.value })}
            aria-label="Sort by"
          >
            {ANIME_SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </section>
      </div>
    </aside>
  );
}
