import type { Metadata } from 'next';
import { HomeView } from '@/views/HomeView';
import type { MovieResponse } from '@/types/tmdb';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Home',
};

async function getInitialFeatured() {
  const params = new URLSearchParams({
    api_key: process.env.NEXT_PUBLIC_API_KEY || 'dfa4c2c7c1de1005adee824dc5593672',
  });
  try {
    const response = await fetch(`https://api.themoviedb.org/3/trending/movie/day?${params}`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return [];
    const data = await response.json() as MovieResponse;
    return data.results ?? [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const featured = await getInitialFeatured();
  return <HomeView initialFeatured={featured} />;
}
