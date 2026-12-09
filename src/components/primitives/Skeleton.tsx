import React from 'react';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  shape?: 'rect' | 'circle' | 'text' | 'poster' | 'keyart';
  block?: boolean;
  className?: string;
}

const px = (v?: number | string) =>
  v === undefined ? undefined : typeof v === 'number' ? `${v}px` : v;

export function Skeleton({
  width,
  height,
  radius,
  shape = 'rect',
  block = false,
  className = '',
}: SkeletonProps) {
  return (
    <span
      className={`lm-skeleton lm-skeleton--${shape} ${block ? 'lm-skeleton--block' : ''} ${className}`.trim()}
      style={{
        width: px(width),
        height: px(height),
        borderRadius: px(radius),
      }}
      aria-hidden="true"
    />
  );
}
