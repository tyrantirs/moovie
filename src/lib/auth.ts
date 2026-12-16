import { readStorage, writeStorage } from './storage';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StoredAccount extends AuthUser {
  passwordHash: string;
}

const USERS_KEY = 'lm:auth:users';
const SESSION_KEY = 'lm:auth:session';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function hashPassword(password: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(password);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < password.length; i += 1) {
    hash ^= password.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function toPublicUser(account: StoredAccount): AuthUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
  };
}

export function getSessionUser(): AuthUser | null {
  return readStorage<AuthUser | null>(SESSION_KEY, null);
}

export async function signUpUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);

  if (name.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (input.password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const accounts = readStorage<StoredAccount[]>(USERS_KEY, []);
  if (accounts.some((acc) => acc.email === email)) {
    throw new Error('An account with this email already exists.');
  }

  const passwordHash = await hashPassword(input.password);
  const newAccount: StoredAccount = {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `usr_${Date.now().toString(36)}`,
    name,
    email,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeStorage(USERS_KEY, [...accounts, newAccount]);
  const user = toPublicUser(newAccount);
  writeStorage(SESSION_KEY, user);
  return user;
}

export async function signInUser(input: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const email = normalizeEmail(input.email);
  if (!email || !input.password) {
    throw new Error('Please enter both your email and password.');
  }

  const accounts = readStorage<StoredAccount[]>(USERS_KEY, []);
  const account = accounts.find((acc) => acc.email === email);
  if (!account) {
    throw new Error('Invalid email or password.');
  }

  const passwordHash = await hashPassword(input.password);
  if (account.passwordHash !== passwordHash) {
    throw new Error('Invalid email or password.');
  }

  const user = toPublicUser(account);
  writeStorage(SESSION_KEY, user);
  return user;
}

export function signOutUser(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}
