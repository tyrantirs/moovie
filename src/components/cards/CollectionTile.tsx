import React from 'react';
import Link from 'next/link';

interface CollectionTileProps {
  to: string;
  title: string;
  eyebrow?: string;
  description?: string;
  imageUrl?: string;
  tint?: string;
}

export function CollectionTile({
  to,
  title,
  eyebrow = '',
  description = '',
  imageUrl = '',
  tint = 'rgba(255, 90, 31, 0.35)',
}: CollectionTileProps) {
  return (
    <article
      className="collection-tile"
      style={{ '--tile-tint': tint } as React.CSSProperties}
    >
      <Link href={to} className="collection-tile__link" aria-label={title}>
        <div className="collection-tile__frame">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="collection-tile__img"
            />
          ) : (
            <div className="collection-tile__placeholder" aria-hidden="true" />
          )}
          <div className="collection-tile__wash" aria-hidden="true" />
          <div className="collection-tile__inner">
            {eyebrow && <span className="eyebrow collection-tile__eyebrow">{eyebrow}</span>}
            <h3 className="collection-tile__title">{title}</h3>
            {description && <p className="collection-tile__desc">{description}</p>}
            <span className="collection-tile__cta">
              <span>Explore</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
