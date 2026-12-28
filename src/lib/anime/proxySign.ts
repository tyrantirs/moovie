import crypto from 'node:crypto';

// Signed, expiring stream-proxy URLs. The proxy route verifies this
// signature before fetching anything, so /api/stream/proxy cannot be
// abused as an open proxy by third parties who discover the endpoint.

export interface SignedProxyTarget {
  url: string;
  referer: string;
  origin: string;
  /** Base64 repeating XOR key for obfuscated playlists (Palkia), if any. */
  xorKey: string;
}

function proxySecret(): string {
  return process.env.STREAM_PROXY_SECRET || process.env.SHIELD_SECRET || '';
}

export function signProxyUrl(upstream: string, referer: string, origin: string, ttlSeconds = 1800, xorKey?: string): string {
  const payload = Buffer.from(JSON.stringify({
    u: upstream,
    r: referer,
    o: origin,
    ...(xorKey ? { x: xorKey } : {}),
    e: Date.now() + ttlSeconds * 1000,
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', proxySecret()).update(payload).digest('base64url');
  return `/api/stream/proxy?d=${payload}.${sig}`;
}

export function verifyProxyParam(param: string | null): SignedProxyTarget | null {
  if (!param) return null;
  const [payload, sig] = param.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', proxySecret()).update(payload).digest('base64url');
  const got = Buffer.from(sig);
  const want = Buffer.from(expected);
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { u?: string; r?: string; o?: string; x?: string; e?: number };
    if (!data.u || typeof data.e !== 'number' || data.e <= Date.now()) return null;
    return { url: data.u, referer: data.r || '', origin: data.o || '', xorKey: data.x || '' };
  } catch {
    return null;
  }
}
