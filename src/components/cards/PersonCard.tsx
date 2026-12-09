import React from 'react';
import Link from 'next/link';
import { getWebImage } from '@/lib/image';

interface PersonCardProps {
  id: number | string;
  name: string;
  profilePath?: string | null;
  role?: string;
  department?: string;
}

export function PersonCard({
  id,
  name,
  profilePath = null,
  role = '',
  department = '',
}: PersonCardProps) {
  const imageUrl = profilePath ? getWebImage(profilePath, 'small') : '';
  const initials = name
    ? name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0].toUpperCase())
        .join('')
    : '·';

  return (
    <article className="person-card">
      <Link href={`/actor/${id}`} className="person-card__link" aria-label={name}>
        <div className="person-card__avatar">
          {imageUrl ? (
            <img src={imageUrl} alt={name} loading="lazy" decoding="async" />
          ) : (
            <div className="person-card__initial">
              <span>{initials}</span>
            </div>
          )}
          <span className="person-card__ring" aria-hidden="true" />
        </div>

        <div className="person-card__body">
          <h4 className="person-card__name">{name}</h4>
          {role ? (
            <p className="person-card__role">{role}</p>
          ) : department ? (
            <p className="person-card__role">{department}</p>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
