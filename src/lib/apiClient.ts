const TOKEN_KEY = 'lm:auth:token';
const CLIENT_ID_KEY = 'lm:client:id';

export function getApiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
}

export function getWsUrl(roomId?: string): string {
  if (typeof window === 'undefined') return '';
  const apiBase = getApiBase();
  let origin: string;
  if (apiBase) {
    origin = apiBase.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
  } else {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    origin = `${proto}//${window.location.host}`;
  }
  const params = new URLSearchParams();
  if (roomId) params.set('room', roomId);
  const token = getAuthToken();
  if (token) params.set('token', token);
  const query = params.size ? `?${params.toString()}` : '';
  return `${origin}/ws${query}`;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getClientId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    let id = window.localStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `cli_${Date.now().toString(36)}`;
      window.localStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-client-id': getClientId(),
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}
