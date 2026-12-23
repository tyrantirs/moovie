import { apiRequest, getAuthToken, setAuthToken } from './apiClient';
import { readStorage, writeStorage } from './storage';

export interface AuthUser {
  id: string;
  name: string;
  userCode: string;
  createdAt: string;
  requiresPinReset?: boolean;
}

export interface SignUpResult {
  user: AuthUser;
  pin: string;
  userCode: string;
}

const SESSION_KEY = 'lm:auth:session';

export function isAdminName(name?: string | null): boolean {
  return (name || '').trim().toLowerCase() === 'admin';
}

export function getSessionUser(): AuthUser | null {
  return readStorage<AuthUser | null>(SESSION_KEY, null);
}

export async function refreshSessionUser(): Promise<AuthUser | null> {
  if (!getAuthToken()) return getSessionUser();
  try {
    const res = await apiRequest<{ user: AuthUser }>('/api/auth/me');
    writeStorage(SESSION_KEY, res.user);
    return res.user;
  } catch {
    return getSessionUser();
  }
}

export async function signUpUser(input: { username: string; pin: string }): Promise<SignUpResult> {
  const res = await apiRequest<{ user: AuthUser; token: string; userCode: string }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setAuthToken(res.token);
  writeStorage(SESSION_KEY, res.user);
  return { user: res.user, pin: input.pin, userCode: res.userCode };
}

export async function setAccountPin(pin: string): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/pin', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

export async function signInUser(input: {
  username: string;
  pin: string;
}): Promise<AuthUser> {
  const res = await apiRequest<{ user: AuthUser; token: string }>('/api/auth/signin', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setAuthToken(res.token);
  writeStorage(SESSION_KEY, res.user);
  return res.user;
}

export function signOutUser(): void {
  setAuthToken(null);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}
