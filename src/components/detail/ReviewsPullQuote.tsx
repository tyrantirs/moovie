import React from 'react';

export interface ReviewEntry {
  id: string;
  author: string;
  content: string;
  created_at?: string;
  url?: string;
}

interface ReviewsPullQuoteProps {
  reviews: ReviewEntry[];
  title?: string;
  eyebrow?: string;
  maxLength?: number;
  ariaLabel?: string;
}

export function ReviewsPullQuote({
  reviews,
  title = 'Pressed into print',
  eyebrow = 'The Critics',
  maxLength = 360,
  ariaLabel = 'Critical reviews',
}: ReviewsPullQuoteProps) {
  if (!reviews.length) return null;

  const excerpt = (text: string) => {
    if (!text) return '';
    const clean = text.replace(/\s+/g, ' ').trim();
    if (clean.length <= maxLength) return clean;
    const slice = clean.slice(0, maxLength);
    const lastSpace = slice.lastIndexOf(' ');
    return `${slice.slice(0, lastSpace > 0 ? lastSpace : maxLength)}…`;
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <section className="reviews" aria-label={ariaLabel}>
      <header className="reviews__head">
        {eyebrow && <p className="eyebrow reviews__eyebrow">{eyebrow}</p>}
        <h2 className="reviews__title display">{title}</h2>
      </header>

      <ul className="reviews__list" role="list">
        {reviews.map((r) => (
          <li key={r.id} className="reviews__item">
            <blockquote className="reviews__quote">
              <span className="reviews__mark" aria-hidden="true">“</span>
              <p className="reviews__body">{excerpt(r.content)}</p>
            </blockquote>
            <footer className="reviews__attr">
              <span className="reviews__author">{r.author}</span>
              {r.created_at && (
                <span className="reviews__date">{formatDate(r.created_at)}</span>
              )}
              {r.url && (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="reviews__link"
                >
                  Read full review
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
                      d="M14 4h6v6M20 4L10 14"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              )}
            </footer>
          </li>
        ))}
      </ul>
    </section>
  );
}
