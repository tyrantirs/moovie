'use client';

import React from 'react';

interface ChipProps {
  active?: boolean;
  toggleable?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  onToggle?: (next: boolean) => void;
  className?: string;
}

export function Chip({
  active = false,
  toggleable = true,
  disabled = false,
  size = 'md',
  leading,
  trailing,
  children,
  onClick,
  onToggle,
  className = '',
}: ChipProps) {
  const classes = [
    'lm-chip',
    `lm-chip--${size}`,
    active ? 'is-active' : '',
    disabled ? 'is-disabled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const handleClick = (e: React.MouseEvent) => {
    if (disabled) return;
    onClick?.(e);
    if (toggleable) onToggle?.(!active);
  };

  if (toggleable) {
    return (
      <button
        type="button"
        aria-pressed={active}
        disabled={disabled}
        className={classes}
        onClick={handleClick}
      >
        {leading}
        <span className="lm-chip__label">{children}</span>
        {trailing}
      </button>
    );
  }

  return (
    <span className={classes} onClick={handleClick}>
      {leading}
      <span className="lm-chip__label">{children}</span>
      {trailing}
    </span>
  );
}
