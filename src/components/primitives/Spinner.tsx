import React from 'react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'ember' | 'bone' | 'current';
  label?: string;
}

export function Spinner({
  size = 'md',
  tone = 'ember',
  label = 'Loading',
}: SpinnerProps) {
  return (
    <span
      className={`lm-spinner lm-spinner--${size} lm-spinner--${tone}`}
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
    </span>
  );
}
