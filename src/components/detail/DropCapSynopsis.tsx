import React from 'react';

interface DropCapSynopsisProps {
  body?: string;
  eyebrow?: string;
  ariaLabel?: string;
}

export function DropCapSynopsis({
  body = '',
  eyebrow = 'The Synopsis',
  ariaLabel = 'Synopsis',
}: DropCapSynopsisProps) {
  const paragraphs = (body || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const firstLetter = paragraphs[0]?.[0] ?? '';
  const restOfFirst = paragraphs[0]?.slice(1) ?? '';
  const showDropCap = !!firstLetter && /[A-Za-z]/.test(firstLetter);

  return (
    <section className="synopsis" aria-label={ariaLabel}>
      {eyebrow && <p className="eyebrow synopsis__eyebrow">{eyebrow}</p>}
      <div className="synopsis__body">
        {paragraphs.length > 0 ? (
          paragraphs.map((para, idx) => (
            <p
              key={idx}
              className={`synopsis__p ${idx === 0 ? 'synopsis__p--lead' : ''}`}
            >
              {idx === 0 && showDropCap ? (
                <>
                  <span className="synopsis__dropcap">{firstLetter}</span>
                  {restOfFirst}
                </>
              ) : (
                para
              )}
            </p>
          ))
        ) : (
          <p className="synopsis__empty meta">No synopsis filed for this title.</p>
        )}
      </div>
    </section>
  );
}
