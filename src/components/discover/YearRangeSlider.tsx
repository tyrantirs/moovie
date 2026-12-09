'use client';

import React, { useCallback, useRef } from 'react';

interface YearRangeSliderProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (next: [number, number]) => void;
  label?: string;
  step?: number;
}

export function YearRangeSlider({
  min,
  max,
  value,
  onChange,
  label = 'Year range',
  step = 1,
}: YearRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [localMin, localMax] = [value[0] ?? min, value[1] ?? max];
  const span = Math.max(1, max - min);
  const minPct = ((localMin - min) / span) * 100;
  const maxPct = ((localMax - min) / span) * 100;

  const valueFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return min;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const raw = min + ratio * span;
      return Math.round(raw / step) * step;
    },
    [min, span, step]
  );

  const startDrag = (which: 'min' | 'max', e: React.PointerEvent) => {
    e.preventDefault();
    const move = (ev: PointerEvent) => {
      const nextVal = valueFromClientX(ev.clientX);
      if (which === 'min') {
        onChange([Math.min(Math.max(min, nextVal), localMax), localMax]);
      } else {
        onChange([localMin, Math.max(Math.min(max, nextVal), localMin)]);
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const onTrackPointerDown = (e: React.PointerEvent) => {
    const val = valueFromClientX(e.clientX);
    const distMin = Math.abs(val - localMin);
    const distMax = Math.abs(val - localMax);
    if (distMin <= distMax) {
      onChange([Math.min(Math.max(min, val), localMax), localMax]);
    } else {
      onChange([localMin, Math.max(Math.min(max, val), localMin)]);
    }
  };

  const onKey = (which: 'min' | 'max', e: React.KeyboardEvent) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : 0;
    if (!delta) return;
    e.preventDefault();
    if (which === 'min') {
      onChange([Math.min(Math.max(min, localMin + delta), localMax), localMax]);
    } else {
      onChange([localMin, Math.max(Math.min(max, localMax + delta), localMin)]);
    }
  };

  return (
    <div className="range">
      <header className="range__head">
        <p className="eyebrow range__label">{label}</p>
        <p className="range__display meta" aria-live="polite">
          <span>{localMin}</span>
          <span className="range__dash" aria-hidden="true">–</span>
          <span>{localMax}</span>
        </p>
      </header>

      <div className="range__track" ref={trackRef} onPointerDown={onTrackPointerDown}>
        <div className="range__rail" aria-hidden="true" />
        <div
          className="range__fill"
          style={{ left: `${minPct}%`, width: `${Math.max(0, maxPct - minPct)}%` }}
          aria-hidden="true"
        />

        <button
          type="button"
          className="range__handle range__handle--min"
          style={{ left: `${minPct}%` }}
          aria-label={`Minimum ${label.toLowerCase()}`}
          aria-valuemin={min}
          aria-valuemax={localMax}
          aria-valuenow={localMin}
          role="slider"
          onKeyDown={(e) => onKey('min', e)}
          onPointerDown={(e) => {
            e.stopPropagation();
            startDrag('min', e);
          }}
        />

        <button
          type="button"
          className="range__handle range__handle--max"
          style={{ left: `${maxPct}%` }}
          aria-label={`Maximum ${label.toLowerCase()}`}
          aria-valuemin={localMin}
          aria-valuemax={max}
          aria-valuenow={localMax}
          role="slider"
          onKeyDown={(e) => onKey('max', e)}
          onPointerDown={(e) => {
            e.stopPropagation();
            startDrag('max', e);
          }}
        />
      </div>

      <div className="range__ticks" aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}
