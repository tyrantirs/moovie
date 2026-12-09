'use client';

import React from 'react';
import Link from 'next/link';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  to?: string;
  href?: string;
  loading?: boolean;
  iconOnly?: boolean;
  block?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  to,
  href,
  disabled = false,
  loading = false,
  iconOnly = false,
  block = false,
  leading,
  trailing,
  className = '',
  children,
  onClick,
  ...rest
}: ButtonProps) {
  const classes = [
    'lm-btn',
    `lm-btn--${variant}`,
    `lm-btn--${size}`,
    iconOnly ? 'lm-btn--icon-only' : '',
    block ? 'lm-btn--block' : '',
    loading ? 'is-loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {loading && <span className="lm-btn__spinner" aria-hidden="true" />}
      <span className={`lm-btn__content ${loading ? 'is-hidden' : ''}`}>
        {leading}
        {children}
        {trailing}
      </span>
    </>
  );

  if (to) {
    return (
      <Link href={to} className={classes} aria-disabled={disabled || undefined}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      className={classes}
      onClick={(e) => {
        if (disabled || loading) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      {...rest}
    >
      {content}
    </button>
  );
}
