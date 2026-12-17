'use client';

import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, getWsUrl } from '@/lib/apiClient';

type Channel = 'general' | 'help';
interface ChatMessage {
  id: string;
  channel: Channel;
  sender: string;
  senderRole?: 'member' | 'moderator';
  text: string;
  timestamp: string;
}
interface GifItem { id: string; title: string; url: string; preview: string }

const isKlipyUrl = (text: string) => /^https:\/\/static\.klipy\.com\//i.test(text);

export function CommunityChat() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<Channel>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [gifOpen, setGifOpen] = useState(false);
  const [gifQuery, setGifQuery] = useState('');
  const [gifs, setGifs] = useState<GifItem[]>([]);
  const [gifLoading, setGifLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const messageCache = useRef<Record<Channel, ChatMessage[] | null>>({ general: null, help: null });
  const activeChannel = useRef(channel);
  activeChannel.current = channel;

  const rememberMessage = (target: Channel, message: ChatMessage) => {
    const cached = messageCache.current[target] || [];
    if (cached.some((item) => item.id === message.id)) return;
    const updated = [...cached, message].slice(-100);
    messageCache.current[target] = updated;
    if (activeChannel.current === target) setMessages(updated);
  };

  const loadMessages = useCallback(async () => {
    const target = channel;
    const cached = messageCache.current[target];
    setMessages(cached || []);
    try {
      const result = await apiRequest<{ messages: ChatMessage[] }>(`/api/community-chat/${target}/messages`);
      const fresh = result.messages || [];
      const merged = new Map([...fresh, ...(messageCache.current[target] || [])].map((message) => [message.id, message]));
      const synced = [...merged.values()]
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
        .slice(-100);
      messageCache.current[target] = synced;
      if (activeChannel.current === target) setMessages(synced);
    } catch {
      if (!cached && activeChannel.current === target) setMessages([]);
    }
  }, [channel]);

  useEffect(() => {
    if (!open) return;
    void loadMessages();
    const socket = new WebSocket(getWsUrl(`CHAT_${channel.toUpperCase()}`));
    socket.onopen = () => socket.send(JSON.stringify({ type: 'subscribe', roomId: `CHAT_${channel.toUpperCase()}` }));
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'message_added' && data.message?.channel === channel) {
          rememberMessage(channel, data.message);
        }
      } catch { /* Ignore malformed socket events. */ }
    };
    return () => socket.close();
  }, [open, channel, loadMessages]);

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  const loadGifs = async (query: string) => {
    setGifLoading(true);
    try {
      const params = new URLSearchParams({ q: query });
      const result = await apiRequest<{ gifs: GifItem[] }>(`/api/gifs/search?${params}`);
      setGifs(result.gifs || []);
    } catch { setGifs([]); }
    finally { setGifLoading(false); }
  };

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending || !user) return;
    const target = channel;
    setSending(true);
    setDraft('');
    setGifOpen(false);
    try {
      const result = await apiRequest<{ message: ChatMessage }>(`/api/community-chat/${target}/messages`, {
        method: 'POST', body: JSON.stringify({ text: clean }),
      });
      rememberMessage(target, result.message);
    } catch { setDraft(clean); }
    finally { setSending(false); }
  };

  const submit = (event: FormEvent) => { event.preventDefault(); void send(draft); };

  return (
    <div className={`community-chat ${open ? 'is-open' : ''}`}>
      {open && <section className="community-chat__panel" aria-label="Community chat">
        <header className="community-chat__header">
          <div className="community-chat__tabs" role="tablist" aria-label="Chat channels">
            {(['general', 'help'] as Channel[]).map((item) => <button key={item} type="button" role="tab" aria-selected={channel === item} className={channel === item ? 'is-active' : ''} onClick={() => { setMessages(messageCache.current[item] || []); setChannel(item); setGifOpen(false); }}>{item === 'general' ? 'General' : 'Help'}</button>)}
          </div>
          <button type="button" className="community-chat__close" aria-label="Close chat" onClick={() => setOpen(false)}>×</button>
        </header>
        <div className="community-chat__messages" ref={listRef} aria-live="polite">
          {messages.length === 0 ? <p className="community-chat__empty">{channel === 'general' ? 'Welcome to Moovie. Say hello!' : 'Need a hand? Ask the community.'}</p> : messages.map((message) => <article className={`community-chat__message ${message.senderRole === 'moderator' ? 'is-moderator' : ''}`} key={message.id}>
            <time>{new Date(message.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}</time>
            <div><strong>{message.sender}</strong>{message.senderRole === 'moderator' && <span className="community-chat__moderator-badge">(MOD)</span>}{isKlipyUrl(message.text) ? <img className="community-chat__gif" src={message.text} alt="Shared GIF" loading="lazy" /> : <p>{message.text}</p>}</div>
          </article>)}
        </div>
        {gifOpen && <div className="community-chat__gif-picker">
          <form onSubmit={(event) => { event.preventDefault(); void loadGifs(gifQuery); }}><input aria-label="Search GIFs" placeholder="Search GIFs" value={gifQuery} onChange={(event) => setGifQuery(event.target.value)} /><button type="submit">Search</button></form>
          <div className="community-chat__gif-grid">{gifLoading ? <span>Loading GIFs…</span> : gifs.map((gif) => <button key={gif.id} type="button" title={gif.title} onClick={() => void send(gif.url)}><img src={gif.preview || gif.url} alt={gif.title} loading="lazy" /></button>)}</div>
        </div>}
        {user ? <form className="community-chat__composer" onSubmit={submit}>
          <input aria-label={`Message ${channel}`} placeholder={`Message #${channel}`} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={400} />
          <button type="button" className="community-chat__gif-button" aria-label="Choose a GIF" onClick={() => { const next = !gifOpen; setGifOpen(next); if (next && gifs.length === 0) void loadGifs(''); }}>GIF</button>
          <button type="submit" className="community-chat__send" aria-label="Send message" disabled={sending || !draft.trim()}>↑</button>
        </form> : <Link className="community-chat__signin" href="/sign-in">Sign in to chat</Link>}
      </section>}
      <button type="button" className="community-chat__toggle site-header__icon-btn" aria-label={open ? 'Close community chat' : 'Open community chat'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.2 3.5 20V5.5A2.5 2.5 0 0 1 6 3h12a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18 16H8.8L7 18.2Z" /><path d="M8 8h8M8 11.5h5" /></svg>
      </button>
    </div>
  );
}
