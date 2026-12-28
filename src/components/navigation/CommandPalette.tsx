'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { addSearchTerm, getSearchHistory } from '@/lib/history';
import { fetchMultiSearch, isAnimeSearchResult } from '@/lib/api/search';

type LiveResult = { id: number; type: 'movie' | 'tv' | 'person'; title: string; detail?: string };

interface JumpItem {
  label: string;
  path: string;
  hint: string;
  icon: React.ReactNode;
}

const JUMP_ITEMS: JumpItem[] = [
  {
    label: 'Home',
    path: '/',
    hint: 'G H',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M3 11 12 3l9 8v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    label: 'Movies',
    path: '/movies',
    hint: 'G M',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v16M17 4v16M3 9h4M3 14h4M17 9h4M17 14h4" />
      </svg>
    ),
  },
  {
    label: 'TV Shows',
    path: '/tv-shows',
    hint: 'G T',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="m8 3 4 3 4-3" />
      </svg>
    ),
  },
  {
    label: 'Anime',
    path: '/anime',
    hint: 'G A',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z" />
        <path d="M19 15l.9 2.3L22 18l-2.1.7L19 21l-.9-2.3L16 18l2.1-.7L19 15z" />
      </svg>
    ),
  },
  {
    label: 'Watchlist',
    path: '/watchlist',
    hint: 'G W',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
];

export function CommandPalette() {
  const { open, closePalette } = useCommandPalette();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [recentTerms, setRecentTerms] = useState<string[]>([]);
  const [liveResults, setLiveResults] = useState<LiveResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setRecentTerms(getSearchHistory().slice(0, 5));
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    const term = query.trim();
    let cancelled = false;
    if (!open || term.length < 2) {
      setLiveResults([]);
      setSearching(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const result = await fetchMultiSearch(term);
        if (cancelled) return;
        setLiveResults([
          ...result.movies.slice(0, 4).map((item) => ({ id: item.id, type: 'movie' as const, title: item.title || item.original_title || 'Untitled', detail: isAnimeSearchResult(item) ? 'Anime' : 'Movie' })),
          ...result.tv.slice(0, 4).map((item) => ({ id: item.id, type: 'tv' as const, title: item.name || item.original_name || 'Untitled', detail: isAnimeSearchResult(item) ? 'Anime' : 'Series' })),
          ...result.people.slice(0, 3).map((item) => ({ id: item.id, type: 'person' as const, title: item.name, detail: item.known_for_department || 'Person' })),
        ]);
      } catch {
        if (!cancelled) setLiveResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const trimmed = query.trim();
  const filteredJump = useMemo(() => {
    if (!trimmed) return JUMP_ITEMS;
    const lower = trimmed.toLowerCase();
    return JUMP_ITEMS.filter((j) => j.label.toLowerCase().includes(lower));
  }, [trimmed]);

  const jumpOffset = trimmed ? 1 : recentTerms.length;
  const totalCount = (trimmed ? 1 : recentTerms.length) + filteredJump.length;

  const goTo = (path: string) => {
    closePalette();
    router.push(path);
  };

  const runSearch = (term = trimmed) => {
    if (!term) return;
    addSearchTerm(term);
    closePalette();
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closePalette();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (totalCount ? (i + 1) % totalCount : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (totalCount ? (i - 1 + totalCount) % totalCount : 0));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (trimmed && activeIdx === 0) {
        runSearch(trimmed);
      } else if (!trimmed && activeIdx < recentTerms.length) {
        runSearch(recentTerms[activeIdx]);
      } else {
        const jIdx = activeIdx - jumpOffset;
        if (filteredJump[jIdx]) {
          goTo(filteredJump[jIdx].path);
        } else if (trimmed) {
          runSearch(trimmed);
        }
      }
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="lm-palette"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) closePalette();
      }}
    >
      <div className="lm-palette__shell">
        <div className="lm-palette__input-row">
          <svg className="lm-palette__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={onKeyDown}
            type="text"
            className="lm-palette__input"
            placeholder="Search movies, shows, people — or jump to a page"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="lm-palette__esc">ESC</kbd>
        </div>

        <div className="lm-palette__list" role="listbox">
          {trimmed && (
            <div className="lm-palette__group">
              <div className="lm-palette__group-label eyebrow">Search</div>
              <button
                type="button"
                className={`lm-palette__item ${activeIdx === 0 ? 'is-active' : ''}`}
                role="option"
                aria-selected={activeIdx === 0}
                onMouseEnter={() => setActiveIdx(0)}
                onClick={() => runSearch(trimmed)}
              >
                <span className="lm-palette__item-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </span>
                <span className="lm-palette__item-label">
                  Search for <em>&ldquo;{trimmed}&rdquo;</em>
                </span>
                <span className="lm-palette__item-hint meta">↵</span>
              </button>
            </div>
          )}

          {trimmed.length >= 2 && (searching || liveResults.length > 0) && (
            <div className="lm-palette__group">
              <div className="lm-palette__group-label eyebrow">Live results</div>
              {searching && liveResults.length === 0 && <p className="lm-palette__empty">Searching…</p>}
              {liveResults.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  className="lm-palette__item"
                  role="option"
                  onClick={() => goTo(item.type === 'movie' ? `/movie/${item.id}` : item.type === 'tv' ? `/tv-show/${item.id}` : `/actor/${item.id}`)}
                >
                  <span className="lm-palette__item-icon" aria-hidden="true">{item.type === 'movie' ? '▣' : item.type === 'tv' ? '▤' : '◉'}</span>
                  <span className="lm-palette__item-label">{item.title}</span>
                  <span className="lm-palette__item-hint meta">{item.detail}</span>
                </button>
              ))}
            </div>
          )}

          {!trimmed && recentTerms.length > 0 && (
            <div className="lm-palette__group">
              <div className="lm-palette__group-label eyebrow">Recent</div>
              {recentTerms.map((term, i) => (
                <button
                  key={`r-${term}`}
                  type="button"
                  className={`lm-palette__item ${activeIdx === i ? 'is-active' : ''}`}
                  role="option"
                  aria-selected={activeIdx === i}
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => runSearch(term)}
                >
                  <span className="lm-palette__item-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                  </span>
                  <span className="lm-palette__item-label">{term}</span>
                </button>
              ))}
            </div>
          )}

          {filteredJump.length > 0 && (
            <div className="lm-palette__group">
              <div className="lm-palette__group-label eyebrow">Jump to</div>
              {filteredJump.map((item, i) => (
                <button
                  key={item.path}
                  type="button"
                  className={`lm-palette__item ${activeIdx === jumpOffset + i ? 'is-active' : ''}`}
                  role="option"
                  aria-selected={activeIdx === jumpOffset + i}
                  onMouseEnter={() => setActiveIdx(jumpOffset + i)}
                  onClick={() => goTo(item.path)}
                >
                  <span className="lm-palette__item-icon">{item.icon}</span>
                  <span className="lm-palette__item-label">{item.label}</span>
                  <span className="lm-palette__item-hint meta">{item.hint}</span>
                </button>
              ))}
            </div>
          )}

          {totalCount === 0 && (
            <div className="lm-palette__empty">
              No matches. Search TMDB for <em>&ldquo;{trimmed}&rdquo;</em>
            </div>
          )}
        </div>

        <footer className="lm-palette__footer">
          <span className="meta">
            <kbd>↑</kbd>
            <kbd>↓</kbd> Navigate
          </span>
          <span className="meta">
            <kbd>↵</kbd> Select
          </span>
          <span className="meta">
            <kbd>ESC</kbd> Close
          </span>
        </footer>
      </div>
    </div>,
    document.body
  );
}
