'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Drawer } from '@/components/primitives';
import { useCommandPalette } from '@/context/CommandPaletteContext';

interface NavItem {
  label: string;
  path: string;
  match: (p: string) => boolean;
  num: number;
}

const primaryNav: NavItem[] = [
  { label: 'Home', path: '/', match: (p) => p === '/', num: 1 },
  {
    label: 'Movies',
    path: '/movies',
    match: (p) => p === '/movies' || p.startsWith('/movie/'),
    num: 2,
  },
  {
    label: 'Shows',
    path: '/tv-shows',
    match: (p) =>
      p === '/tv-shows' || p === '/tv' || p.startsWith('/tv-show/') || p.startsWith('/tv/'),
    num: 3,
  },
  {
    label: 'Actors',
    path: '/actors',
    match: (p) => p === '/actors' || p.startsWith('/actor/'),
    num: 4,
  },
  { label: 'Watchlist', path: '/watchlist', match: (p) => p === '/watchlist', num: 5 },
];

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const { openPalette } = useCommandPalette();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modKey, setModKey] = useState('Ctrl+');

  useEffect(() => {
    if (typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)) {
      setModKey('⌘');
    }
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openFromDrawer = () => {
    setDrawerOpen(false);
    openPalette();
  };

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container-lm site-header__inner">
        <Link href="/" className="site-header__logo" aria-label="Moovie home">
          <span className="site-header__wordmark">
            <span className="site-header__name">Moovie</span>
            <span className="site-header__kicker eyebrow">A Cinema Periodical</span>
          </span>
        </Link>

        <nav className="site-header__nav" aria-label="Primary">
          {primaryNav.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`site-header__link ${item.match(pathname) ? 'is-active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          <button
            className="site-header__search"
            type="button"
            aria-label="Open search (⌘K)"
            onClick={openPalette}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span className="site-header__search-label">Search</span>
            <kbd className="site-header__search-kbd">{modKey}K</kbd>
          </button>

          <Link href="/watchlist" className="site-header__icon-btn" aria-label="Watchlist">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
          </Link>

          <button
            className="site-header__icon-btn site-header__menu"
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} side="right" title="Moovie">
        <nav className="site-header__drawer-nav" aria-label="Mobile">
          {primaryNav.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`site-header__drawer-link ${item.match(pathname) ? 'is-active' : ''}`}
              onClick={() => setDrawerOpen(false)}
            >
              <span className="eyebrow site-header__drawer-num">0{item.num}</span>
              <span className="site-header__drawer-label">{item.label}</span>
            </Link>
          ))}

          <button
            type="button"
            className="site-header__drawer-link site-header__drawer-search"
            onClick={openFromDrawer}
          >
            <span className="eyebrow site-header__drawer-num">✦</span>
            <span className="site-header__drawer-label">Search &amp; Jump</span>
          </button>
        </nav>
      </Drawer>
    </header>
  );
}
