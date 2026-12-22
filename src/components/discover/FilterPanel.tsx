'use client';

import React, { useState } from 'react';
import { Chip } from '@/components/primitives';
import { GenreChips } from './GenreChips';
import { YearRangeSlider } from './YearRangeSlider';
import type { Genre } from '@/types/tmdb';

export type MediaKind = 'movie' | 'tv';

export interface DiscoverFilters {
  genres: number[];
  yearRange: [number, number];
  minRating: number;
  runtimeBand: string;
  language: string;
  sortBy: string;
}

interface FilterPanelProps {
  kind?: MediaKind;
  genres: Genre[];
  genresLoading?: boolean;
  filters: DiscoverFilters;
  yearBounds?: [number, number];
  ariaLabel?: string;
  onChange: (next: DiscoverFilters) => void;
  onReset: () => void;
}

const RATING_STEPS = [0, 5, 6, 7, 8, 9];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
  { code: 'it', label: 'Italian' },
  { code: 'de', label: 'German' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Chinese' },
  { code: 'hi', label: 'Hindi' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'ru', label: 'Russian' },
  { code: 'ar', label: 'Arabic' },
];

export function FilterPanel({
  kind = 'movie',
  genres,
  genresLoading = false,
  filters,
  yearBounds = [1950, new Date().getFullYear() + 2],
  ariaLabel = 'Filter panel',
  onChange,
  onReset,
}: FilterPanelProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const runtimeBands =
    kind === 'tv'
      ? [
          { value: 'any', label: 'Any length' },
          { value: 'short', label: '< 30m' },
          { value: 'standard', label: '30–59m' },
          { value: 'long', label: '60m+' },
        ]
      : [
          { value: 'any', label: 'Any length' },
          { value: 'short', label: '< 90m' },
          { value: 'standard', label: '90–119m' },
          { value: 'feature', label: '120–149m' },
          { value: 'epic', label: '150m+' },
        ];

  const sortOptions =
    kind === 'tv'
      ? [
          { value: 'popularity.desc', label: 'Most popular' },
          { value: 'first_air_date.desc', label: 'Newest first' },
          { value: 'first_air_date.asc', label: 'Oldest first' },
          { value: 'vote_average.desc', label: 'Highest rated' },
          { value: 'vote_count.desc', label: 'Most voted' },
          { value: 'name.asc', label: 'A–Z' },
        ]
      : [
          { value: 'popularity.desc', label: 'Most popular' },
          { value: 'release_date.desc', label: 'Newest first' },
          { value: 'release_date.asc', label: 'Oldest first' },
          { value: 'vote_average.desc', label: 'Highest rated' },
          { value: 'vote_count.desc', label: 'Most voted' },
          { value: 'revenue.desc', label: 'Top grossing' },
          { value: 'title.asc', label: 'A–Z' },
        ];

  const hasActiveFilters =
    filters.genres.length > 0 ||
    filters.minRating > 0 ||
    (filters.runtimeBand && filters.runtimeBand !== 'any') ||
    !!filters.language ||
    filters.sortBy !== sortOptions[0].value ||
    filters.yearRange[0] !== yearBounds[0] ||
    filters.yearRange[1] !== yearBounds[1];

  const patch = (changes: Partial<DiscoverFilters>) =>
    onChange({ ...filters, ...changes });

  return (
    <aside className="filter-panel" aria-label={ariaLabel}>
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
            genres={genres}
            value={filters.genres}
            label="Genres"
            loading={genresLoading}
            onChange={(ids) => patch({ genres: ids })}
          />
        </section>

        <section className="filter-panel__section">
          <YearRangeSlider
            min={yearBounds[0]}
            max={yearBounds[1]}
            value={filters.yearRange}
            label="Year"
            onChange={(range) => patch({ yearRange: range })}
          />
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Minimum rating</p>
            <p className="filter-panel__row-display meta">
              <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 2l2.9 6.88L22 9.82l-5.34 4.94L18.18 22 12 18.27 5.82 22l1.52-7.24L2 9.82l7.1-.94z"
                />
              </svg>
              {filters.minRating.toFixed(1)}
            </p>
          </header>
          <div className="filter-panel__stepper" role="group" aria-label="Minimum rating">
            {RATING_STEPS.map((v) => (
              <button
                key={v}
                type="button"
                className={`filter-panel__stepper-btn ${filters.minRating === v ? 'is-active' : ''}`}
                onClick={() => patch({ minRating: v })}
              >
                {v === 0 ? 'Any' : `${v.toFixed(0)}+`}
              </button>
            ))}
          </div>
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Runtime</p>
          </header>
          <div className="filter-panel__chips" role="group" aria-label="Runtime band">
            {runtimeBands.map((band) => (
              <Chip
                key={band.value}
                active={filters.runtimeBand === band.value}
                size="sm"
                onToggle={() => patch({ runtimeBand: band.value })}
              >
                {band.label}
              </Chip>
            ))}
          </div>
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Original language</p>
          </header>
          <select
            className="filter-panel__select"
            value={filters.language}
            onChange={(e) => patch({ language: e.target.value })}
          >
            <option value="">Any language</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </section>

        <section className="filter-panel__section">
          <header className="filter-panel__row-head">
            <p className="eyebrow filter-panel__row-label">Sort by</p>
          </header>
          <select
            className="filter-panel__select"
            value={filters.sortBy}
            onChange={(e) => patch({ sortBy: e.target.value })}
          >
            {sortOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </section>
      </div>
    </aside>
  );
}
