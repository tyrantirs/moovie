'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type Density = 'poster' | 'keyart' | 'episode' | 'person' | 'collection' | 'free';

interface Columns {
  base?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
}

interface RailProps {
  title?: string;
  eyebrow?: string;
  description?: string;
  moreTo?: string;
  moreLabel?: string;
  density?: Density;
  peekRoom?: boolean;
  columns?: Columns;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const DEFAULT_COLUMNS: Record<Density, Required<Columns>> = {
  poster: { base: 2.4, sm: 3.4, md: 4.4, lg: 6.4, xl: 6.8 },
  keyart: { base: 1.2, sm: 1.8, md: 2.4, lg: 3.2, xl: 3.6 },
  episode: { base: 1.2, sm: 1.8, md: 2.4, lg: 3.2, xl: 3.6 },
  person: { base: 3.4, sm: 4.4, md: 5.4, lg: 6.4, xl: 7.4 },
  collection: { base: 1.4, sm: 2.2, md: 2.8, lg: 4.4, xl: 4.8 },
  free: { base: 1.2, sm: 2, md: 3, lg: 4, xl: 5 },
};

export function Rail({
  title = '',
  eyebrow = '',
  description = '',
  moreTo,
  moreLabel = 'More',
  density = 'poster',
  peekRoom = true,
  columns = {},
  headerAction,
  children,
}: RailProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [showArrows, setShowArrows] = useState(false);

  const cols = { ...DEFAULT_COLUMNS[density], ...columns };

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setShowArrows(max > 8);
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft >= max - 4);
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState);
    return () => window.removeEventListener('resize', syncScrollState);
  }, [syncScrollState, children]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  const trackStyle = {
    '--rail-cols-base': String(cols.base),
    '--rail-cols-sm': String(cols.sm),
    '--rail-cols-md': String(cols.md),
    '--rail-cols-lg': String(cols.lg),
    '--rail-cols-xl': String(cols.xl),
  } as React.CSSProperties;

  return (
    <section
      className={`rail rail--${density} ${peekRoom ? 'has-peek-room' : ''} ${
        atStart ? 'is-at-start' : ''
      } ${atEnd ? 'is-at-end' : ''}`}
    >
      {(title || eyebrow || moreTo) && (
        <header className="rail__header container-lm">
          <div className="rail__heading">
            {eyebrow && <span className="eyebrow rail__eyebrow">{eyebrow}</span>}
            {title && <h2 className="rail__title">{title}</h2>}
            {description && <p className="rail__description">{description}</p>}
          </div>

          <div className="rail__header-right">
            {headerAction}
            {moreTo && (
              <Link href={moreTo} className="rail__more">
                <span>{moreLabel}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            )}

            {showArrows && (
              <div className="rail__arrows">
                <button
                  type="button"
                  className="rail__arrow"
                  disabled={atStart}
                  aria-label="Scroll backward"
                  onClick={() => scrollByDir(-1)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="rail__arrow"
                  disabled={atEnd}
                  aria-label="Scroll forward"
                  onClick={() => scrollByDir(1)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </header>
      )}

      <div className="rail__viewport">
        <div
          ref={trackRef}
          className="rail__track no-scrollbar"
          style={trackStyle}
          onScroll={syncScrollState}
        >
          {children}
        </div>
      </div>
    </section>
  );
}
