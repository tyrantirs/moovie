'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { getApiBase } from '@/lib/apiClient';

type Overview = {
  stats: { users: number; comments: number; watchTogetherRooms: number };
  latestUsers: { name: string; createdAt: string }[];
};
type AdminUser = { id: string; name: string; createdAt: string; isModerator: boolean };
type ShieldEntry = {
  ip: string; scope: string; permanent: boolean; expiresAt: string | null;
  reason: string; detail?: string; score?: number; ua?: string; path?: string;
  url?: string; origin?: string; referer?: string;
  hits: number; blockedAt: string; source?: string;
};
type ShieldEvent = {
  ts: string; action: string; ip?: string; reason?: string; scope?: string;
  permanent?: boolean; kind?: string; path?: string; score?: number; source?: string;
};
type ShieldData = {
  entries: ShieldEntry[];
  whitelist: { ip: string; note?: string; addedAt?: string }[];
  summary: { blocked: number; siteBlocked: number; whitelisted: number };
};
type GroqKeySlot = {
  slot: number;
  hasKey: boolean;
  masked: string;
  status: 'ready' | 'cooldown' | 'invalid' | 'empty';
  cooldownUntil: string | null;
  lastError: string | null;
  failures: number;
  uses: number;
  lastUsedAt: string | null;
  updatedAt: string | null;
};
type YoutubeKeySlot = GroqKeySlot;

function groqStatusLabel(key: { status: string; cooldownUntil: string | null }): string {
  if (key.status === 'empty') return 'Empty';
  if (key.status === 'invalid') return 'Invalid key';
  if (key.status === 'cooldown' && key.cooldownUntil) {
    return `Cooling down until ${new Date(key.cooldownUntil).toLocaleString()}`;
  }
  return 'Ready';
}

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
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [savingUser, setSavingUser] = useState('');
  const [shield, setShield] = useState<ShieldData | null>(null);
  const [shieldEvents, setShieldEvents] = useState<ShieldEvent[]>([]);
  const [shieldBusy, setShieldBusy] = useState('');
  const [blockIp, setBlockIp] = useState('');
  const [blockScope, setBlockScope] = useState<'site' | 'api'>('site');
  const [blockDuration, setBlockDuration] = useState('0');
  const [shieldError, setShieldError] = useState('');
  const [groqKeys, setGroqKeys] = useState<GroqKeySlot[]>([]);
  const [groqDrafts, setGroqDrafts] = useState<Record<number, string>>({});
  const [groqBusy, setGroqBusy] = useState('');
  const [groqError, setGroqError] = useState('');
  const [groqNotice, setGroqNotice] = useState('');
  const [ytKeys, setYtKeys] = useState<YoutubeKeySlot[]>([]);
  const [ytDrafts, setYtDrafts] = useState<Record<number, string>>({});
  const [ytBusy, setYtBusy] = useState('');
  const [ytError, setYtError] = useState('');
  const [ytNotice, setYtNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadShield = useCallback(async (adminToken: string) => {
    try {
      const [blockedData, eventsData] = await Promise.all([
        adminRequest<ShieldData>('/api/admin/shield/blocked', adminToken),
        adminRequest<{ events: ShieldEvent[] }>('/api/admin/shield/events?limit=30', adminToken),
      ]);
      setShield(blockedData);
      setShieldEvents(eventsData.events || []);
      setShieldError('');
    } catch (err) {
      setShield(null);
      setShieldEvents([]);
      setShieldError(err instanceof Error ? err.message : 'Shield unavailable.');
    }
  }, []);

  const loadGroqKeys = useCallback(async (adminToken: string) => {
    try {
      const data = await adminRequest<{ keys: GroqKeySlot[] }>('/api/admin/groq-keys', adminToken);
      setGroqKeys(data.keys || []);
      setGroqError('');
    } catch (err) {
      setGroqKeys([]);
      setGroqError(err instanceof Error ? err.message : 'Could not load API keys.');
    }
  }, []);

  const loadYoutubeKeys = useCallback(async (adminToken: string) => {
    try {
      const data = await adminRequest<{ keys: YoutubeKeySlot[] }>('/api/admin/youtube-keys', adminToken);
      setYtKeys(data.keys || []);
      setYtError('');
    } catch (err) {
      setYtKeys([]);
      setYtError(err instanceof Error ? err.message : 'Could not load YouTube keys.');
    }
  }, []);

  const loadOverview = useCallback(async (adminToken: string) => {
    try {
      const [data, memberData] = await Promise.all([
        adminRequest<Overview>('/api/admin/overview', adminToken),
        adminRequest<{ users: AdminUser[] }>('/api/admin/users', adminToken),
      ]);
      setOverview(data);
      setUsers(memberData.users);
      void loadShield(adminToken);
      void loadGroqKeys(adminToken);
      void loadYoutubeKeys(adminToken);
      setToken(adminToken);
      setError('');
    } catch (err) {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      setToken('');
      setOverview(null);
      setUsers([]);
      setGroqKeys([]);
      setYtKeys([]);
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
    setUsers([]);
    setShield(null);
    setShieldEvents([]);
    setGroqKeys([]);
    setGroqDrafts({});
    setGroqError('');
    setGroqNotice('');
    setYtKeys([]);
    setYtDrafts({});
    setYtError('');
    setYtNotice('');
    setError('');
  }

  async function shieldAction(action: 'block' | 'unblock' | 'whitelist' | 'unwhitelist', ip: string) {
    if (!token || shieldBusy) return;
    setShieldBusy(`${action}:${ip}`);
    setShieldError('');
    try {
      if (action === 'block') {
        await adminRequest('/api/admin/shield/block', token, {
          method: 'POST',
          body: JSON.stringify({
            ip,
            scope: blockScope,
            durationHours: Number(blockDuration) || 0,
            reason: 'manual-block',
          }),
        });
      } else if (action === 'unblock') {
        await adminRequest('/api/admin/shield/unblock', token, { method: 'POST', body: JSON.stringify({ ip }) });
      } else {
        await adminRequest('/api/admin/shield/whitelist', token, {
          method: 'POST',
          body: JSON.stringify({ ip, enabled: action === 'whitelist', note: 'via admin panel' }),
        });
      }
      await loadShield(token);
    } catch (err) {
      setShieldError(err instanceof Error ? err.message : 'Shield action failed.');
    } finally {
      setShieldBusy('');
    }
  }

  async function handleShieldBlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ip = blockIp.trim();
    if (!ip) return;
    await shieldAction('block', ip);
    setBlockIp('');
  }

  async function groqKeyAction(slot: number, action: 'save' | 'clear' | 'test') {
    if (!token || groqBusy) return;
    setGroqBusy(`${action}:${slot}`);
    setGroqError('');
    setGroqNotice('');
    try {
      if (action === 'save') {
        const apiKey = (groqDrafts[slot] || '').trim();
        if (!apiKey) return;
        await adminRequest(`/api/admin/groq-keys/${slot}`, token, {
          method: 'PUT',
          body: JSON.stringify({ apiKey }),
        });
        setGroqDrafts((drafts) => ({ ...drafts, [slot]: '' }));
        setGroqNotice(`Key ${slot} saved — the bot will use it automatically when earlier keys run out.`);
      } else if (action === 'clear') {
        await adminRequest(`/api/admin/groq-keys/${slot}`, token, { method: 'DELETE' });
        setGroqNotice(`Key ${slot} removed.`);
      } else {
        const result = await adminRequest<{ ok: boolean }>(`/api/admin/groq-keys/${slot}/test`, token, { method: 'POST' });
        if (result.ok) setGroqNotice(`Key ${slot} works — Groq replied OK.`);
      }
      await loadGroqKeys(token);
    } catch (err) {
      setGroqNotice('');
      setGroqError(err instanceof Error ? err.message : 'Key action failed.');
      await loadGroqKeys(token);
    } finally {
      setGroqBusy('');
    }
  }

  async function youtubeKeyAction(slot: number, action: 'save' | 'clear' | 'test') {
    if (!token || ytBusy) return;
    setYtBusy(`${action}:${slot}`);
    setYtError('');
    setYtNotice('');
    try {
      if (action === 'save') {
        const apiKey = (ytDrafts[slot] || '').trim();
        if (!apiKey) return;
        await adminRequest(`/api/admin/youtube-keys/${slot}`, token, {
          method: 'PUT',
          body: JSON.stringify({ apiKey }),
        });
        setYtDrafts((drafts) => ({ ...drafts, [slot]: '' }));
        setYtNotice(`YouTube key ${slot} saved — search rotates to it automatically when earlier keys run out.`);
      } else if (action === 'clear') {
        await adminRequest(`/api/admin/youtube-keys/${slot}`, token, { method: 'DELETE' });
        setYtNotice(`YouTube key ${slot} removed.`);
      } else {
        const result = await adminRequest<{ ok: boolean }>(`/api/admin/youtube-keys/${slot}/test`, token, { method: 'POST' });
        if (result.ok) setYtNotice(`YouTube key ${slot} works — search replied OK.`);
      }
      await loadYoutubeKeys(token);
    } catch (err) {
      setYtNotice('');
      setYtError(err instanceof Error ? err.message : 'Key action failed.');
      await loadYoutubeKeys(token);
    } finally {
      setYtBusy('');
    }
  }

  async function setModerator(user: AdminUser) {
    if (!token || savingUser) return;
    setSavingUser(user.id);
    setError('');
    try {
      const result = await adminRequest<{ user: AdminUser }>(
        `/api/admin/users/${encodeURIComponent(user.id)}/moderator`,
        token,
        { method: 'PUT', body: JSON.stringify({ enabled: !user.isModerator }) }
      );
      setUsers((current) => current.map((item) => item.id === user.id ? result.user : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update moderator access.');
    } finally {
      setSavingUser('');
    }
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
            <div className="admin-members__heading"><div><h2>Members &amp; moderators</h2><p>Grant chat moderator status to trusted members.</p></div></div>
            {users.length ? (
              <div className="admin-members__list">
                {users.map((user) => (
                  <div className="admin-member" key={user.id}>
                    <div className="admin-member__identity">
                      <strong>{user.name}</strong>
                      {user.isModerator && <span className="admin-member__badge">Moderator</span>}
                    </div>
                    <button
                      type="button"
                      className={`admin-member__action ${user.isModerator ? 'is-moderator' : ''}`}
                      onClick={() => void setModerator(user)}
                      disabled={Boolean(savingUser)}
                      aria-label={`${user.isModerator ? 'Remove moderator status from' : 'Make'} ${user.name}${user.isModerator ? '' : ' a moderator'}`}
                    >
                      {savingUser === user.id ? 'Saving…' : user.isModerator ? 'Remove' : 'Make moderator'}
                    </button>
                  </div>
                ))}
              </div>
            ) : <p className="admin-members__empty">No member accounts yet.</p>}
          </section>
          <section className="admin-members admin-shield">
            <div className="admin-members__heading">
              <div><h2>Moovie Shield</h2><p>Auto-blocked scrapers and leechers. Alerts also go to Discord with Block / Unblock buttons.</p></div>
              <button className="admin-member__action" onClick={() => token && void loadShield(token)} disabled={Boolean(shieldBusy)}>Refresh</button>
            </div>
            {shieldError && <p className="admin-form__error" role="alert">{shieldError}</p>}
            <form className="admin-shield__form" onSubmit={handleShieldBlock}>
              <input
                className="admin-shield__ip"
                value={blockIp}
                onChange={(e) => setBlockIp(e.target.value.trim())}
                placeholder="IP or CIDR to block (e.g. 203.0.113.9 or 203.0.113.0/24)"
                aria-label="IP or CIDR to block"
                inputMode="text"
                autoComplete="off"
              />
              <select value={blockScope} onChange={(e) => setBlockScope(e.target.value as 'site' | 'api')} aria-label="Block scope">
                <option value="site">Site-wide (nginx)</option>
                <option value="api">Stream APIs only</option>
              </select>
              <select value={blockDuration} onChange={(e) => setBlockDuration(e.target.value)} aria-label="Block duration">
                <option value="0">Permanent</option>
                <option value="24">24 hours</option>
                <option value="168">7 days</option>
              </select>
              <button type="submit" className="admin-member__action" disabled={Boolean(shieldBusy) || !blockIp}>Block IP</button>
            </form>
            {!shield ? (
              <p className="admin-members__empty">Shield status unavailable — is the guard service running?</p>
            ) : (
              <>
                <div className="admin-shield__list">
                  {shield.entries.length ? shield.entries.map((entry) => (
                    <div className="admin-member" key={entry.ip}>
                      <div className="admin-member__identity">
                        <strong className="admin-shield__mono">{entry.ip}</strong>
                        <span className="admin-member__badge">{entry.scope}</span>
                        <span className="admin-shield__meta">{entry.reason}{entry.permanent ? ' · permanent' : entry.expiresAt ? ` · until ${new Date(entry.expiresAt).toLocaleString()}` : ''} · {entry.hits} hit{entry.hits === 1 ? '' : 's'} · {new Date(entry.blockedAt).toLocaleString()}</span>
                        {entry.url && <span className="admin-shield__meta admin-shield__ua">{entry.url}</span>}
                        {entry.origin && <span className="admin-shield__meta">origin: {entry.origin}</span>}
                        {entry.referer && <span className="admin-shield__meta admin-shield__ua">referer: {entry.referer}</span>}
                        {entry.ua && <span className="admin-shield__meta admin-shield__ua">{entry.ua}</span>}
                      </div>
                      <div className="admin-shield__actions">
                        <button type="button" className="admin-member__action" disabled={Boolean(shieldBusy)} onClick={() => void shieldAction('whitelist', entry.ip)}>{shieldBusy === `whitelist:${entry.ip}` ? 'Saving…' : 'Whitelist'}</button>
                        <button type="button" className="admin-member__action is-moderator" disabled={Boolean(shieldBusy)} onClick={() => void shieldAction('unblock', entry.ip)}>{shieldBusy === `unblock:${entry.ip}` ? 'Saving…' : 'Unblock'}</button>
                      </div>
                    </div>
                  )) : <p className="admin-members__empty">Nothing blocked right now.</p>}
                </div>
                {shield.whitelist.length > 0 && (
                  <div className="admin-shield__list">
                    {shield.whitelist.map((entry) => (
                      <div className="admin-member" key={entry.ip}>
                        <div className="admin-member__identity">
                          <strong className="admin-shield__mono">{entry.ip}</strong>
                          <span className="admin-member__badge">whitelisted</span>
                          {entry.note && <span className="admin-shield__meta">{entry.note}</span>}
                        </div>
                        <button type="button" className="admin-member__action is-moderator" disabled={Boolean(shieldBusy)} onClick={() => void shieldAction('unwhitelist', entry.ip)}>{shieldBusy === `unwhitelist:${entry.ip}` ? 'Saving…' : 'Remove'}</button>
                      </div>
                    ))}
                  </div>
                )}
                {shieldEvents.length > 0 && (
                  <div className="admin-shield__events">
                    <h3>Recent Shield events</h3>
                    {shieldEvents.slice(0, 15).map((evt, index) => (
                      <p key={`${evt.ts}-${index}`} className="admin-shield__event">
                        <time>{new Date(evt.ts).toLocaleString()}</time>
                        <strong>{evt.action}</strong>
                        {evt.ip && <span className="admin-shield__mono">{evt.ip}</span>}
                        {evt.reason && <span>{evt.reason}</span>}
                        {evt.path && <span className="admin-shield__ua">{evt.path}</span>}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
          <section className="admin-members admin-groq">
            <div className="admin-members__heading">
              <div><h2>@bot API keys (Groq)</h2><p>Up to 10 keys. When one hits its usage limit, the bot switches to the next key automatically — nothing to do manually.</p></div>
              <button className="admin-member__action" onClick={() => token && void loadGroqKeys(token)} disabled={Boolean(groqBusy)}>Refresh</button>
            </div>
            {groqNotice && <p className="admin-groq__notice" role="status">{groqNotice}</p>}
            {groqError && <p className="admin-form__error" role="alert">{groqError}</p>}
            {groqKeys.length ? (
              <div className="admin-groq__list">
                {groqKeys.map((key) => {
                  const draft = groqDrafts[key.slot] || '';
                  return (
                    <div className="admin-member admin-groq__row" key={key.slot}>
                      <div className="admin-member__identity">
                        <strong>Key {key.slot}</strong>
                        <span className={`admin-member__badge admin-groq__badge--${key.status}`}>{groqStatusLabel(key)}</span>
                        <span className="admin-shield__mono">{key.hasKey ? key.masked : 'No key set'}</span>
                        {key.uses > 0 && <span className="admin-shield__meta">used {key.uses}x</span>}
                        {key.lastError && <span className="admin-shield__meta admin-shield__ua">{key.lastError}</span>}
                      </div>
                      <div className="admin-groq__edit">
                        <input
                          className="admin-groq__input"
                          type="password"
                          autoComplete="off"
                          spellCheck={false}
                          placeholder={key.hasKey ? 'Paste a new key to replace…' : 'Paste Groq API key (gsk_…)'}
                          value={draft}
                          onChange={(e) => setGroqDrafts((drafts) => ({ ...drafts, [key.slot]: e.target.value }))}
                          aria-label={`Groq API key for slot ${key.slot}`}
                        />
                        <button type="button" className="admin-member__action" disabled={Boolean(groqBusy) || !draft.trim()} onClick={() => void groqKeyAction(key.slot, 'save')}>{groqBusy === `save:${key.slot}` ? 'Saving…' : 'Save'}</button>
                        <button type="button" className="admin-member__action" disabled={Boolean(groqBusy) || !key.hasKey} onClick={() => void groqKeyAction(key.slot, 'test')}>{groqBusy === `test:${key.slot}` ? 'Testing…' : 'Test'}</button>
                        <button type="button" className="admin-member__action is-moderator" disabled={Boolean(groqBusy) || !key.hasKey} onClick={() => void groqKeyAction(key.slot, 'clear')}>{groqBusy === `clear:${key.slot}` ? 'Removing…' : 'Clear'}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : <p className="admin-members__empty">Key status unavailable.</p>}
          </section>
          <section className="admin-members admin-groq">
            <div className="admin-members__heading">
              <div><h2>YouTube search keys</h2><p>Up to 10 YouTube Data API keys. When one hits its daily quota, search switches to the next key automatically.</p></div>
              <button className="admin-member__action" onClick={() => token && void loadYoutubeKeys(token)} disabled={Boolean(ytBusy)}>Refresh</button>
            </div>
            {ytNotice && <p className="admin-groq__notice" role="status">{ytNotice}</p>}
            {ytError && <p className="admin-form__error" role="alert">{ytError}</p>}
            {ytKeys.length ? (
              <div className="admin-groq__list">
                {ytKeys.map((key) => {
                  const draft = ytDrafts[key.slot] || '';
                  return (
                    <div className="admin-member admin-groq__row" key={key.slot}>
                      <div className="admin-member__identity">
                        <strong>Key {key.slot}</strong>
                        <span className={`admin-member__badge admin-groq__badge--${key.status}`}>{groqStatusLabel(key)}</span>
                        <span className="admin-shield__mono">{key.hasKey ? key.masked : 'No key set'}</span>
                        {key.uses > 0 && <span className="admin-shield__meta">used {key.uses}x</span>}
                        {key.lastError && <span className="admin-shield__meta admin-shield__ua">{key.lastError}</span>}
                      </div>
                      <div className="admin-groq__edit">
                        <input
                          className="admin-groq__input"
                          type="password"
                          autoComplete="off"
                          spellCheck={false}
                          placeholder={key.hasKey ? 'Paste a new key to replace…' : 'Paste YouTube API key (AIza…)'}
                          value={draft}
                          onChange={(e) => setYtDrafts((drafts) => ({ ...drafts, [key.slot]: e.target.value }))}
                          aria-label={`YouTube API key for slot ${key.slot}`}
                        />
                        <button type="button" className="admin-member__action" disabled={Boolean(ytBusy) || !draft.trim()} onClick={() => void youtubeKeyAction(key.slot, 'save')}>{ytBusy === `save:${key.slot}` ? 'Saving…' : 'Save'}</button>
                        <button type="button" className="admin-member__action" disabled={Boolean(ytBusy) || !key.hasKey} onClick={() => void youtubeKeyAction(key.slot, 'test')}>{ytBusy === `test:${key.slot}` ? 'Testing…' : 'Test'}</button>
                        <button type="button" className="admin-member__action is-moderator" disabled={Boolean(ytBusy) || !key.hasKey} onClick={() => void youtubeKeyAction(key.slot, 'clear')}>{ytBusy === `clear:${key.slot}` ? 'Removing…' : 'Clear'}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : <p className="admin-members__empty">Key status unavailable.</p>}
          </section>
          {error && <p className="admin-form__error" role="alert">{error}</p>}
        </section>
      )}
      <p className="admin-page__foot">MOOVIE · PRIVATE ADMINISTRATION</p>
    </main>
  );
}
