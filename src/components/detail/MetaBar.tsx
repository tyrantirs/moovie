import React from 'react';

export interface MetaEntry {
  label: string;
  value: string | number | null | undefined;
  href?: string;
  accent?: boolean;
}

interface MetaBarProps {
  items: MetaEntry[];
  ariaLabel?: string;
}

export function MetaBar({ items, ariaLabel = 'Title metadata' }: MetaBarProps) {
  const visibleItems = (items ?? []).filter(
    (i) => i && i.value !== null && i.value !== undefined && i.value !== ''
  );

  if (visibleItems.length === 0) return null;

  return (
    <dl className="metabar meta" aria-label={ariaLabel}>
      {visibleItems.map((item) => (
        <div key={item.label} className="metabar__entry">
          <dt className="metabar__label">{item.label}</dt>
          <dd className={`metabar__value ${item.accent ? 'metabar__value--accent' : ''}`}>
            {item.href ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="metabar__link"
              >
                {item.value}
                <svg
                  viewBox="0 0 24 24"
                  width="11"
                  height="11"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M14 4h6v6M20 4L10 14M5 5h4M5 19h14v-8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            ) : (
              item.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
