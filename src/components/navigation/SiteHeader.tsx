'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Drawer } from '@/components/primitives';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isAdminName } from '@/lib/auth';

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
  {
    label: 'Watch Together',
    path: '/watch-together',
    match: (p) => p.startsWith('/watch-together'),
    num: 6,
  },
];

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const { openPalette } = useCommandPalette();
  const { user, ready, signOut } = useAuth();
  const { addToast } = useToast();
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

  const handleSignOut = () => {
    signOut();
    setDrawerOpen(false);
    addToast('Signed out.', 'info');
  };

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container-lm site-header__inner">
        <Link href="/" className="site-header__logo" aria-label="moovie home">
          <span className="site-header__wordmark">
            <span className="site-header__mark-text">moovie</span>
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

          <Link href="/settings" className="site-header__icon-btn" aria-label="Settings" title="Settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>

          {ready &&
            (user ? (
              <div className="site-header__user">
                {!isAdminName(user.name) && (
                  <span className="site-header__avatar" aria-hidden="true">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="site-header__user-name">{user.name.split(' ')[0]}</span>
                <button
                  type="button"
                  className="site-header__icon-btn site-header__logout"
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={handleSignOut}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            ) : (
              <Link href="/sign-in" className="site-header__auth-btn">
                Sign in
              </Link>
            ))}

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

          <Link
            href="/settings"
            className={`site-header__drawer-link ${pathname === '/settings' ? 'is-active' : ''}`}
            onClick={() => setDrawerOpen(false)}
          >
            <span className="eyebrow site-header__drawer-num">⚙</span>
            <span className="site-header__drawer-label">Settings</span>
          </Link>

          {ready &&
            (user ? (
              <button
                type="button"
                className="site-header__drawer-link"
                onClick={handleSignOut}
              >
                <span className="eyebrow site-header__drawer-num">→</span>
                <span className="site-header__drawer-label">
                  Sign out ({user.name.split(' ')[0]})
                </span>
              </button>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className={`site-header__drawer-link ${pathname === '/sign-in' ? 'is-active' : ''}`}
                  onClick={() => setDrawerOpen(false)}
                >
                  <span className="eyebrow site-header__drawer-num">06</span>
                  <span className="site-header__drawer-label">Sign in</span>
                </Link>
                <Link
                  href="/sign-up"
                  className={`site-header__drawer-link ${pathname === '/sign-up' ? 'is-active' : ''}`}
                  onClick={() => setDrawerOpen(false)}
                >
                  <span className="eyebrow site-header__drawer-num">07</span>
                  <span className="site-header__drawer-label">Create account</span>
                </Link>
              </>
            ))}
        </nav>
      </Drawer>
    </header>
  );
}
