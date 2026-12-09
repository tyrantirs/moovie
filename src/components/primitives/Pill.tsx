import React from 'react';

type Tone = 'neutral' | 'ember' | 'gold' | 'danger' | 'success';
type Size = 'sm' | 'md';

interface PillProps {
  tone?: Tone;
  size?: Size;
  leading?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Pill({
  tone = 'neutral',
  size = 'sm',
  leading,
  children,
  className = '',
}: PillProps) {
  return (
    <span className={`lm-pill lm-pill--${tone} lm-pill--${size} ${className}`.trim()}>
      {leading}
      {children}
    </span>
  );
}
