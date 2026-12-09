'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface TabDef {
  label: string;
  value: string;
  count?: number;
}

interface TabsProps {
  tabs: TabDef[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  variant?: 'underline' | 'pill';
}

export function Tabs({
  tabs,
  value,
  onChange,
  ariaLabel = 'Tabs',
  variant = 'underline',
}: TabsProps) {
  const tablistRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ width: string; transform: string }>({
    width: '0px',
    transform: 'translateX(0px)',
  });

  const activeIdx = tabs.findIndex((t) => t.value === value);

  const updateIndicator = useCallback(() => {
    const el = tabRefs.current[activeIdx];
    if (!el || !tablistRef.current) return;
    const parentRect = tablistRef.current.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    setIndicator({
      width: `${rect.width}px`,
      transform: `translateX(${rect.left - parentRect.left}px)`,
    });
  }, [activeIdx]);

  useEffect(() => {
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [updateIndicator, tabs.length]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = tabs.length - 1;
    let next = activeIdx;
    if (e.key === 'ArrowRight') next = activeIdx === last ? 0 : activeIdx + 1;
    else if (e.key === 'ArrowLeft') next = activeIdx === 0 ? last : activeIdx - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else return;
    e.preventDefault();
    onChange(tabs[next].value);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className={`lm-tabs lm-tabs--${variant}`}>
      <div
        ref={tablistRef}
        className="lm-tabs__list"
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab, idx) => {
          const isActive = tab.value === value;
          return (
            <button
              key={tab.value}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.value}`}
              id={`tab-${tab.value}`}
              tabIndex={isActive ? 0 : -1}
              className={`lm-tabs__tab ${isActive ? 'is-active' : ''}`}
              onClick={() => onChange(tab.value)}
            >
              {tab.count !== undefined && (
                <span className="lm-tabs__count">{tab.count}</span>
              )}
              <span className="lm-tabs__label">{tab.label}</span>
            </button>
          );
        })}
        <span className="lm-tabs__indicator" style={indicator} aria-hidden="true" />
      </div>
    </div>
  );
}
