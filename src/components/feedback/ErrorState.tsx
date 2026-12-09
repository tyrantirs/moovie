'use client';

import React from 'react';
import { Button } from '@/components/primitives';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'This didn’t load.',
  message = 'Check your connection, then try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="error-state container-lm" role="alert">
      <p className="eyebrow">Reel jam</p>
      <h1 className="error-state__title display">{title}</h1>
      <p className="error-state__desc">{message}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}
