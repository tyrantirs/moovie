'use client';

import { useEffect, useState, type RefObject } from 'react';
import { AMBIENT_FALLBACK, extractAmbientColor } from '@/lib/ambientColor';

export function useAmbientColor(
  path: string | null | undefined,
  targetRef?: RefObject<HTMLElement | null>
) {
  const [ambient, setAmbient] = useState(AMBIENT_FALLBACK);

  useEffect(() => {
    let active = true;
    const apply = (value: string) => {
      if (!active) return;
      setAmbient(value);
      const el = targetRef?.current ?? document.documentElement;
      el.style.setProperty('--ambient', value);
    };

    if (!path) {
      apply(AMBIENT_FALLBACK);
      return;
    }

    extractAmbientColor(path).then(apply);
    return () => {
      active = false;
    };
  }, [path, targetRef]);

  return ambient;
}
