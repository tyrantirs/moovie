import tmdbClient from '@/lib/tmdb';
import type {
  ActorCombinedCredits,
  ActorDetails,
  ActorImages,
  ActorResponse,
} from '@/types/tmdb';

export async function fetchTopActors(
  url = 'https://api.themoviedb.org/3/trending/person/day'
): Promise<ActorResponse> {
  const res = await tmdbClient.get<ActorResponse>(url);
  return res.data;
}

export async function fetchActorDetails(id: number | string): Promise<ActorDetails> {
  const res = await tmdbClient.get<ActorDetails>(`3/person/${id}`);
  return res.data;
}

export async function fetchActorImages(id: number | string): Promise<ActorImages> {
  const res = await tmdbClient.get<ActorImages>(`3/person/${id}/images`);
  return res.data;
}

export async function fetchCombinedCredits(
  id: number | string
): Promise<ActorCombinedCredits> {
  const res = await tmdbClient.get<ActorCombinedCredits>(`3/person/${id}/combined_credits`);
  return res.data;
}
