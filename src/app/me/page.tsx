'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/apiClient';
import { useAuth } from '@/context/AuthContext';
import '@/styles/components/me-board.scss';

type Entry = { id: string; title: string; body: string; category: string; date: string };
const categories = ['All posts', 'Stories', 'Journal', 'Notes'];
const THEME_KEY = 'moovie-me-theme';

export default function MePage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filter, setFilter] = useState('All posts');
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Journal');
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDark(localStorage.getItem(THEME_KEY) === 'dark');
    apiRequest<{ entries: Entry[] }>('/api/writing')
      .then((result) => setEntries(result.entries))
      .catch(() => setError('Could not load writing. Please try again in a moment.'))
      .finally(() => setReady(true));
  }, []);

  const visible = useMemo(() => filter === 'All posts' ? entries : entries.filter((entry) => entry.category === filter), [entries, filter]);

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !body.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await apiRequest<{ entry: Entry }>('/api/writing', {
        method: 'POST',
        body: JSON.stringify({ title, body, category }),
      });
      setEntries((current) => [result.entry, ...current]);
      setTitle(''); setBody(''); setWriting(false); setFilter('All posts');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this entry.');
    } finally {
      setSaving(false);
    }
  }

  function toggleTheme() {
    setDark((current) => {
      const next = !current;
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
      return next;
    });
  }

  return <main className={`me-board${dark ? ' me-board--dark' : ''}`}>
    <header className="me-top"><a href="/" className="me-wordmark">moovie<span>.</span></a><span className="me-path">/ me</span><button className="me-theme" onClick={toggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}>{dark ? '☼  Light' : '☾  Dark'}</button><a className="me-home" href="/">← Back to Moovie</a></header>
    <section className="me-intro"><div className="me-kicker"><i /> PERSONAL BOARD <span>•</span> EST. 2026</div><h1>Somewhere to<br /><em>put it all.</em></h1><p>Stories, passing thoughts, things I don’t want to forget.<br className="me-break" /> A small corner of the internet, kept for myself.</p><button className="me-write" onClick={() => { setWriting(!writing); setError(''); }}>{writing ? '×  Close editor' : '+  Write something'}</button></section>
    {writing && <form className="me-editor" onSubmit={publish}><div className="me-editor-head"><span>NEW ENTRY</span><select aria-label="Entry category" value={category} onChange={(e) => setCategory(e.target.value)}>{categories.slice(1).map((item) => <option key={item}>{item}</option>)}</select></div><input autoFocus placeholder="Give it a title…" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /><textarea placeholder="Start wherever you are…" value={body} onChange={(e) => setBody(e.target.value)} rows={7} maxLength={20000} /><div className="me-editor-foot"><span>{user ? 'Your entry will be saved on Moovie.' : <>Sign in to save entries to the archive. <Link href="/sign-in?redirect=%2Fme">Sign in ↗</Link></>}</span><button type="submit" disabled={!user || saving}>{saving ? 'Saving…' : 'Publish entry ↗'}</button></div></form>}
    {error && <p className="me-error" role="alert">{error}</p>}
    <section className="me-feed"><div className="me-feed-head"><div><span className="me-kicker">THE ARCHIVE</span><h2>Latest writing <span>({visible.length})</span></h2></div><nav className="me-filters">{categories.map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</nav></div>
      <div className="me-entries">{visible.map((entry, index) => <article className="me-entry" key={entry.id}><div className="me-entry-top"><span className="me-entry-index">{String(visible.length - index).padStart(2, '0')}</span><span className="me-entry-category">{entry.category}</span><time>{new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date(entry.date)).toUpperCase()}</time></div><h3>{entry.title}</h3><p>{entry.body}</p><div className="me-entry-end">—</div></article>)}</div>
      {ready && !error && visible.length === 0 && <div className="me-empty">Nothing here yet. Start with a few words.</div>}
    </section><footer className="me-footer"><span>MOOVIE / ME</span><span>AN OPEN NOTEBOOK</span></footer>
  </main>;
}
