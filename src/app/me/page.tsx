'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import '@/styles/components/me-board.scss';

type Entry = { id: string; title: string; body: string; category: string; date: string };
const categories = ['All posts', 'Stories', 'Journal', 'Notes'];
const starter: Entry[] = [
  { id: 'welcome', title: 'A little corner of the internet', body: 'A place for unfinished thoughts, small stories, and whatever I feel like putting into words.\n\nNo schedule. No big plan. Just writing.', category: 'Journal', date: 'DEC 19, 2026' },
  { id: 'late-night', title: 'The 2:17 train', body: 'The city looks softer from a train window after midnight. Every lit window is a life I will never know, and for once that feels like enough.', category: 'Stories', date: 'DEC 12, 2026' },
  { id: 'remember', title: 'Things to remember', body: 'Buy oranges. Call home. The good days are usually the quiet ones.', category: 'Notes', date: 'DEC 08, 2026' },
];

export default function MePage() {
  const [entries, setEntries] = useState<Entry[]>(starter);
  const [filter, setFilter] = useState('All posts');
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Journal');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('moovie-me-entries');
      if (saved) setEntries(JSON.parse(saved));
    } catch { /* Keep the sample entries if local storage is unavailable. */ }
    setReady(true);
  }, []);

  const visible = useMemo(() => filter === 'All posts' ? entries : entries.filter((entry) => entry.category === filter), [entries, filter]);
  function publish(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const next = [{ id: crypto.randomUUID(), title: title.trim(), body: body.trim(), category, date: new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date()).toUpperCase() }, ...entries];
    setEntries(next);
    localStorage.setItem('moovie-me-entries', JSON.stringify(next));
    setTitle(''); setBody(''); setWriting(false); setFilter('All posts');
  }

  return <main className="me-board">
    <header className="me-top"><a href="/" className="me-wordmark">moovie<span>.</span></a><span className="me-path">/ me</span><a className="me-home" href="/">← Back to Moovie</a></header>
    <section className="me-intro"><div className="me-kicker"><i /> PERSONAL BOARD <span>•</span> EST. 2026</div><h1>Somewhere to<br /><em>put it all.</em></h1><p>Stories, passing thoughts, things I don’t want to forget.<br className="me-break" /> A small corner of the internet, kept for myself.</p><button className="me-write" onClick={() => setWriting(!writing)}>{writing ? '×  Close editor' : '+  Write something'}</button></section>
    {writing && <form className="me-editor" onSubmit={publish}><div className="me-editor-head"><span>NEW ENTRY</span><select aria-label="Entry category" value={category} onChange={(e) => setCategory(e.target.value)}>{categories.slice(1).map((item) => <option key={item}>{item}</option>)}</select></div><input autoFocus placeholder="Give it a title…" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /><textarea placeholder="Start wherever you are…" value={body} onChange={(e) => setBody(e.target.value)} rows={7} /><div className="me-editor-foot"><span>Your writing is saved in this browser.</span><button type="submit">Publish entry ↗</button></div></form>}
    <section className="me-feed"><div className="me-feed-head"><div><span className="me-kicker">THE ARCHIVE</span><h2>Latest writing <span>({visible.length})</span></h2></div><nav className="me-filters">{categories.map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</nav></div>
      <div className="me-entries">{visible.map((entry, index) => <article className="me-entry" key={entry.id}><div className="me-entry-top"><span className="me-entry-index">{String(visible.length - index).padStart(2, '0')}</span><span className="me-entry-category">{entry.category}</span><time>{entry.date}</time></div><h3>{entry.title}</h3><p>{entry.body}</p><div className="me-entry-end">—</div></article>)}</div>
      {ready && visible.length === 0 && <div className="me-empty">Nothing here yet. Start with a few words.</div>}
    </section><footer className="me-footer"><span>MOOVIE / ME</span><span>AN OPEN NOTEBOOK</span></footer>
  </main>;
}
