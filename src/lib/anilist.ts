// Server-only AniList helpers: OAuth client-credentials token (cached in
// memory) + GraphQL POST. Credentials come from ANILIST_CLIENT_ID /
// ANILIST_CLIENT_SECRET env (server-only); without them requests go
// unauthenticated (public GraphQL still works, lower rate limits).

const ANILIST_GRAPHQL = 'https://graphql.anilist.co';
const ANILIST_TOKEN_URL = 'https://anilist.co/api/v2/oauth/token';

let tokenCache: { token: string; expiresAt: number } | null = null;
let tokenPromise: Promise<string | null> | null = null;

export async function getAniListToken(): Promise<string | null> {
  const clientId = process.env.ANILIST_CLIENT_ID || '';
  const clientSecret = process.env.ANILIST_CLIENT_SECRET || '';
  if (!clientId || !clientSecret) return null;
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  if (!tokenPromise) {
    tokenPromise = (async () => {
      try {
        const res = await fetch(ANILIST_TOKEN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) return null;
        const data = await res.json().catch(() => null) as { access_token?: string; expires_in?: number } | null;
        if (!data?.access_token) return null;
        tokenCache = {
          token: data.access_token,
          expiresAt: Date.now() + Math.max(60, (data.expires_in || 3600) - 120) * 1000,
        };
        return data.access_token;
      } catch {
        return null;
      } finally {
        tokenPromise = null;
      }
    })();
  }
  return tokenPromise;
}

export async function anilistGraphQL<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const token = await getAniListToken();
  const res = await fetch(ANILIST_GRAPHQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`AniList returned ${res.status}`);
  const payload = await res.json().catch(() => null) as { data?: T; errors?: unknown } | null;
  if (!payload?.data) throw new Error('AniList returned no data');
  return payload.data;
}
