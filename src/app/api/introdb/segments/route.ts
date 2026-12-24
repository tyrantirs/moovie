import { NextRequest, NextResponse } from 'next/server';
import { shieldGuard } from '@/lib/shield';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const blocked = await shieldGuard(request, 'introdb');
  if (blocked) return blocked;
  const params = request.nextUrl.searchParams;
  const imdbId = String(params.get('imdbId') || '').trim();
  const type = params.get('type');
  if (!/^tt\d{7,8}$/.test(imdbId) || (type !== 'movie' && type !== 'tv')) {
    return NextResponse.json({ error: 'Invalid IntroDB media identity.' }, { status: 400 });
  }

  const upstreamUrl = new URL('https://api.introdb.app/segments');
  upstreamUrl.searchParams.set('imdb_id', imdbId);
  if (type === 'movie') {
    upstreamUrl.searchParams.set('is_movie', 'true');
  } else {
    const season = Number(params.get('season'));
    const episode = Number(params.get('episode'));
    if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(episode) || episode < 1) {
      return NextResponse.json({ error: 'Invalid IntroDB episode identity.' }, { status: 400 });
    }
    upstreamUrl.searchParams.set('season', String(season));
    upstreamUrl.searchParams.set('episode', String(episode));
  }

  try {
    const response = await fetch(upstreamUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
      next: { revalidate: 300 },
    });
    if (response.status === 404) return NextResponse.json({ data: null });
    if (!response.ok) return NextResponse.json({ error: 'IntroDB is temporarily unavailable.' }, { status: 502 });
    const data = await response.json();
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=1800' } });
  } catch {
    return NextResponse.json({ error: 'Unable to reach IntroDB.' }, { status: 502 });
  }
}
