'use client';

import React, { useEffect, useId, useRef, useState } from 'react';

type SeasonOption = { id: number; season_number: number };

export function SeasonPicker({ seasons, currentSeason, onSeasonChange }: {
  seasons: SeasonOption[];
  currentSeason: number;
  onSeasonChange: (season: number) => void;
}) {
  const availableSeasons = seasons.filter((item) => item.season_number > 0);
  const [open, setOpen] = useState(false);
  const [focusedSeason, setFocusedSeason] = useState(currentSeason);
  const pickerId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef(new Map<number, HTMLButtonElement>());

  useEffect(() => {
    if (open) optionRefs.current.get(focusedSeason)?.focus();
  }, [focusedSeason, open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const selectSeason = (season: number) => {
    onSeasonChange(season);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="season-picker">
      <button
        ref={triggerRef}
        type="button"
        className="season-picker__trigger"
        aria-haspopup="listbox"
        aria-controls={pickerId}
        aria-expanded={open}
        onClick={() => { setFocusedSeason(currentSeason); setOpen((value) => !value); }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setFocusedSeason(currentSeason);
            setOpen(true);
          }
        }}
      >
        Season {currentSeason}<span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div
          id={pickerId}
          className="season-picker__menu"
          role="listbox"
          aria-label="Choose season"
          onKeyDown={(event) => {
            event.stopPropagation();
            const index = availableSeasons.findIndex((item) => item.season_number === focusedSeason);
            if (event.key === 'Escape') {
              event.preventDefault();
              setOpen(false);
              triggerRef.current?.focus();
            } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? availableSeasons.length - 1 : Math.max(0, Math.min(availableSeasons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
              setFocusedSeason(availableSeasons[nextIndex]?.season_number ?? focusedSeason);
            } else if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              selectSeason(focusedSeason);
            }
          }}
        >
          {availableSeasons.map((item) => (
            <button
              key={item.id}
              ref={(node) => { if (node) optionRefs.current.set(item.season_number, node); else optionRefs.current.delete(item.season_number); }}
              type="button"
              className={`season-picker__option ${item.season_number === currentSeason ? 'is-active' : ''}`}
              role="option"
              aria-selected={item.season_number === currentSeason}
              tabIndex={item.season_number === focusedSeason ? 0 : -1}
              onClick={() => selectSeason(item.season_number)}
            >
              Season {item.season_number}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
