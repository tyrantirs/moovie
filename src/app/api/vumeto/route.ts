import { NextRequest, NextResponse } from 'next/server';

const PLAYER_ORIGIN = 'https://player.vumeto.live';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mediaId = params.get('tmdbId') || '';
  const type = params.get('type') === 'tv' ? 'tv' : 'movie';
  const season = Math.max(1, Number(params.get('season') || 1));
  const episode = Math.max(1, Number(params.get('episode') || 1));

  if (!/^\d+$/.test(mediaId) || !Number.isSafeInteger(season) || !Number.isSafeInteger(episode)) {
    return NextResponse.json({ error: 'Invalid Vumeto title or episode.' }, { status: 400 });
  }

  const embedPath = type === 'movie'
    ? `/embed/movie/${mediaId}`
    : `/embed/tv/${mediaId}/${season}/${episode}`;
  const embedUrl = new URL(embedPath, PLAYER_ORIGIN);
  embedUrl.searchParams.set('parentOrigin', request.nextUrl.origin);
  embedUrl.searchParams.set('autoplay', '1');
  embedUrl.searchParams.set('muted', '0');

  try {
    const page = await fetch(embedUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://vumeto.live/' },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!page.ok) return NextResponse.json({ error: 'Vumeto player is unavailable.' }, { status: 502 });
    const html = await page.text();
    const session = html.match(/<meta name="vumeto-session" content="([^"]+)"/i)?.[1];
    if (!session) return NextResponse.json({ error: 'Vumeto did not provide a player session.' }, { status: 502 });

    const resolveUrl = new URL('/_player/resolve', PLAYER_ORIGIN);
    resolveUrl.searchParams.set('type', type);
    resolveUrl.searchParams.set('id', mediaId);
    resolveUrl.searchParams.set('provider', 'stream-library');
    if (type === 'tv') {
      resolveUrl.searchParams.set('season', String(season));
      resolveUrl.searchParams.set('episode', String(episode));
    }

    const resolved = await fetch(resolveUrl, {
      headers: {
        Accept: 'application/json',
        Origin: PLAYER_ORIGIN,
        Referer: embedUrl.toString(),
        'User-Agent': 'Mozilla/5.0',
        'X-Vumeto-Session': session,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(35000),
    });
    if (!resolved.ok) return NextResponse.json({ error: 'Vumeto could not resolve this episode.' }, { status: 502 });

    const payload = await resolved.json();
    const source = Array.isArray(payload?.sources)
      ? payload.sources.find((item: { url?: string }) => typeof item?.url === 'string' && item.url.startsWith('https://media.vumeto.live/') && /\.m3u8(?:\?|$)/i.test(item.url))
      : null;
    if (!source) return NextResponse.json({ error: 'Vumeto has no HLS source for this title.' }, { status: 404 });

    return NextResponse.json({ success: true, streamUrl: source.url, quality: source.quality || source.label || 'auto' }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ error: 'Unable to reach Vumeto.' }, { status: 502 });
  }
}
