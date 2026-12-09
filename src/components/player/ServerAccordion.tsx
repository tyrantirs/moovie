'use client';

import React, { useState } from 'react';
import { Pill } from '@/components/primitives';
import type { Server } from '@/lib/stream';

interface ServerAccordionProps {
  servers: Server[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export function ServerAccordion({
  servers,
  activeIndex,
  onSelect,
}: ServerAccordionProps) {
  const [open, setOpen] = useState(true);
  const activeServerName = servers[activeIndex]?.name || 'Default';

  return (
    <section className={`server-accordion ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="server-accordion__head"
        aria-expanded={open}
        aria-controls="server-accordion-body"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="server-accordion__heading">
          <p className="eyebrow">Projection</p>
          <h3 className="server-accordion__title">Server room</h3>
        </div>

        <div className="server-accordion__summary">
          <Pill tone="ember" size="md">
            <span className="server-accordion__dot" aria-hidden="true" />
            {activeServerName}
          </Pill>
          <span className="meta server-accordion__count">{servers.length} mirrors</span>
          <span className="server-accordion__chev" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </button>

      {open && (
        <div id="server-accordion-body" className="server-accordion__body">
          <ul
            className="server-accordion__grid"
            role="listbox"
            aria-label="Available stream servers"
          >
            {servers.map((server, index) => {
              const isActive = activeIndex === index;
              return (
                <li key={`${server.name}-${index}`}>
                  <button
                    type="button"
                    className={`server-card ${isActive ? 'is-active' : ''}`}
                    role="option"
                    aria-selected={isActive}
                    title={`${server.name} (server ${index + 1})`}
                    onClick={() => onSelect(index)}
                  >
                    <span className="server-card__index meta">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="server-card__body">
                      <span className="server-card__name">{server.name}</span>
                      <span className="server-card__hint meta">Mirror {index + 1}</span>
                    </span>
                    <span className="server-card__state" aria-hidden="true">
                      {isActive && <span className="server-card__active">Live</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="server-accordion__tip meta">
            Switch mirrors if the server stutters or the movie/show won&apos;t load.
          </p>
        </div>
      )}
    </section>
  );
}
