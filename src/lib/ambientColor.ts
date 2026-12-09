import { getWebImage } from './image';

export const AMBIENT_FALLBACK = '255, 90, 31';
const CACHE_PREFIX = 'lm:ambient:';
const memoryCache = new Map<string, string>();

const readSession = (key: string): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(CACHE_PREFIX + key);
  } catch {
    return null;
  }
};

const writeSession = (key: string, value: string): void => {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(CACHE_PREFIX + key, value);
  } catch {
    // ignore quota errors
  }
};

const sampleImage = (img: HTMLImageElement): string => {
  const W = 32;
  const H = 32;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return AMBIENT_FALLBACK;

  ctx.drawImage(img, 0, 0, W, H);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, W, H).data;
  } catch {
    return AMBIENT_FALLBACK;
  }

  let r = 0;
  let g = 0;
  let b = 0;
  let weightSum = 0;

  for (let i = 0; i < data.length; i += 4) {
    const R = data[i];
    const G = data[i + 1];
    const B = data[i + 2];
    const A = data[i + 3];
    if (A < 200) continue;

    const max = Math.max(R, G, B);
    const min = Math.min(R, G, B);
    const v = max / 255;
    if (v < 0.18 || v > 0.95) continue;

    const sat = max === 0 ? 0 : (max - min) / max;
    if (sat < 0.18) continue;

    const weight = sat * sat * v;
    r += R * weight;
    g += G * weight;
    b += B * weight;
    weightSum += weight;
  }

  if (weightSum === 0) {
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      weightSum += 1;
    }
  }

  if (weightSum === 0) return AMBIENT_FALLBACK;
  return `${Math.round(r / weightSum)}, ${Math.round(g / weightSum)}, ${Math.round(b / weightSum)}`;
};

export const extractAmbientColor = (path: string | null | undefined): Promise<string> => {
  if (!path || typeof window === 'undefined') return Promise.resolve(AMBIENT_FALLBACK);

  const cached = memoryCache.get(path);
  if (cached) return Promise.resolve(cached);

  const stored = readSession(path);
  if (stored) {
    memoryCache.set(path, stored);
    return Promise.resolve(stored);
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const value = sampleImage(img);
      memoryCache.set(path, value);
      writeSession(path, value);
      resolve(value);
    };
    img.onerror = () => {
      memoryCache.set(path, AMBIENT_FALLBACK);
      resolve(AMBIENT_FALLBACK);
    };
    img.src = getWebImage(path, 'small');
  });
};
