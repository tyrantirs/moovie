'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { getApiBase } from '@/lib/apiClient';

type Overview = {
  stats: { users: number; comments: number; watchTogetherRooms: number };
  latestUsers: { name: string; createdAt: string }[];
};

const ADMIN_TOKEN_KEY = 'moovie:admin:token';

async function adminRequest<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'Could not load the admin panel.');
  return data as T;
}

export function AdminView() {
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOverview = useCallback(async (adminToken: string) => {
    try {
      const data = await adminRequest<Overview>('/api/admin/overview', adminToken);
      setOverview(data);
      setToken(adminToken);
      setError('');
    } catch (err) {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      setToken('');
      setOverview(null);
      setError(err instanceof Error ? err.message : 'Admin session expired.');
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if (saved) void loadOverview(saved);
  }, [loadOverview]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter all six digits.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${getApiBase()}/api/admin/access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'Could not verify the code.');
      sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setCode('');
      await loadOverview(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the code.');
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    setOverview(null);
    setError('');
  }

  return (
    <main className="admin-page" id="main">
      <div className="admin-page__topline">
        <a className="admin-page__brand" href="/">MOOVIE<span> / ADMIN</span></a>
        {token && <button className="admin-page__logout" onClick={signOut}>Sign out</button>}
      </div>

      {!overview ? (
        <section className="admin-gate" aria-labelledby="admin-title">
          <p className="admin-eyebrow">Private access</p>
          <h1 id="admin-title">Admin panel</h1>
          <p className="admin-gate__copy">Enter your six digit access code to continue.</p>
          <form className="admin-form" onSubmit={handleSubmit}>
            <label className="admin-form__label" htmlFor="admin-code">Access code</label>
            <input
              id="admin-code"
              className="admin-form__input"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              aria-describedby={error ? 'admin-error' : undefined}
              required
              autoFocus
            />
            {error && <p className="admin-form__error" id="admin-error" role="alert">{error}</p>}
            <button className="admin-form__submit" type="submit" disabled={busy || code.length !== 6}>
              {busy ? 'Checking…' : 'Unlock panel'}
            </button>
          </form>
        </section>
      ) : (
        <section className="admin-dashboard">
          <div className="admin-dashboard__heading">
            <div>
              <p className="admin-eyebrow">Overview</p>
              <h1>Good to see you.</h1>
            </div>
            <span className="admin-dashboard__status"><i /> Admin session active</span>
          </div>
          <div className="admin-stats">
            <article className="admin-stat"><span>Registered members</span><strong>{overview.stats.users}</strong><small>All accounts</small></article>
            <article className="admin-stat"><span>Community comments</span><strong>{overview.stats.comments}</strong><small>Across Moovie</small></article>
            <article className="admin-stat"><span>Watch together rooms</span><strong>{overview.stats.watchTogetherRooms}</strong><small>Created rooms</small></article>
          </div>
          <section className="admin-members">
            <div className="admin-members__heading"><div><h2>Recent members</h2><p>The latest accounts created on Moovie.</p></div></div>
            {overview.latestUsers.length ? (
              <div className="admin-members__list">
                {overview.latestUsers.map((user) => (
                  <div className="admin-member" key={`${user.name}-${user.createdAt}`}>
                    <span className="admin-member__avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                    <strong>{user.name}</strong>
                    <time dateTime={user.createdAt}>{new Date(user.createdAt).toLocaleDateString()}</time>
                  </div>
                ))}
              </div>
            ) : <p className="admin-members__empty">No member accounts yet.</p>}
          </section>
          {error && <p className="admin-form__error" role="alert">{error}</p>}
        </section>
      )}
      <p className="admin-page__foot">MOOVIE · PRIVATE ADMINISTRATION</p>
    </main>
  );
}
