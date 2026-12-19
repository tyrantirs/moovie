import type { NextConfig } from 'next';

const assetPrefix = (process.env.NEXT_PUBLIC_ASSET_PREFIX || '')
  .trim()
  .replace(/\/$/, '');

const nextConfig: NextConfig = {
  ...(assetPrefix ? { assetPrefix } : {}),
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
