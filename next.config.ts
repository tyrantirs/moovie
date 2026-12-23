import type { NextConfig } from 'next';

const assetPrefix = (process.env.NEXT_PUBLIC_ASSET_PREFIX || '')
  .trim()
  .replace(/\/$/, '');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(assetPrefix ? { assetPrefix } : {}),
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return [];
    return [{
      source: '/api/subtitles/:path*',
      destination: 'http://127.0.0.1:4000/api/subtitles/:path*',
    }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      ],
    }];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/t/p/**',
      },
    ],
  },
};

export default nextConfig;
