import React from 'react';

export interface StatEntry {
  label: string;
  value: string | number | null | undefined;
  suffix?: string;
  hint?: string;
  accent?: boolean;
}

interface StatsBlockProps {
  stats: StatEntry[];
  title?: string;
  eyebrow?: string;
  ariaLabel?: string;
}

export function StatsBlock({
  stats,
  title = '',
  eyebrow = 'By the numbers',
  ariaLabel = 'Statistics',
}: StatsBlockProps) {
  const visibleStats = (stats ?? []).filter(
    (s) => s && s.value !== null && s.value !== undefined && s.value !== '' && s.value !== 0
  );

  if (visibleStats.length === 0) return null;

  return (
    <aside className="stats-block" aria-label={ariaLabel}>
      {eyebrow && <p className="eyebrow stats-block__eyebrow">{eyebrow}</p>}
      {title && <h3 className="stats-block__title">{title}</h3>}
      <ul className="stats-block__list" role="list">
        {visibleStats.map((stat, idx) => (
          <li key={idx} className="stats-block__item">
            <span className="stats-block__label">{stat.label}</span>
            <span
              className={`stats-block__value ${stat.accent ? 'stats-block__value--accent' : ''}`}
            >
              {stat.value}
              {stat.suffix && <span className="stats-block__suffix">{stat.suffix}</span>}
            </span>
            {stat.hint && <span className="stats-block__hint">{stat.hint}</span>}
          </li>
        ))}
      </ul>
    </aside>
  );
}
