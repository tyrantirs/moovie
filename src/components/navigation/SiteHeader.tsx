'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Drawer } from '@/components/primitives';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isAdminName } from '@/lib/auth';
import { CommunityChat } from '@/components/chat/CommunityChat';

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
  {
    label: 'Watch Together',
    path: '/watch-together',
    match: (p) => p.startsWith('/watch-together'),
    num: 5,
  },
];

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const { openPalette } = useCommandPalette();
  const { user, ready, signOut } = useAuth();
  const { addToast } = useToast();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [profileOpen]);

  const openFromDrawer = () => {
    setDrawerOpen(false);
    openPalette();
  };

  const handleSignOut = () => {
    signOut();
    setDrawerOpen(false);
    setProfileOpen(false);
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

          {ready && (
            <div className="site-header__profile" ref={profileRef}>
              <button
                type="button"
                className={`site-header__auth-btn site-header__profile-btn ${profileOpen ? 'is-open' : ''}`}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((open) => !open)}
              >
                {user ? (
                  <>
                    {!isAdminName(user.name) && (
                      <span className="site-header__avatar" aria-hidden="true">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span>{user.name.split(' ')[0]}</span>
                  </>
                ) : (
                  'Profile'
                )}
              </button>

              {profileOpen && (
                <div className="site-header__profile-menu" role="menu">
                  {user && (
                    <div className="site-header__profile-who">
                      Signed in as <strong>{user.name}</strong>
                    </div>
                  )}
                  <Link
                    href="/watchlist"
                    role="menuitem"
                    className={`site-header__profile-item ${pathname === '/watchlist' ? 'is-active' : ''}`}
                    onClick={() => setProfileOpen(false)}
                  >
                    Watchlist
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    className={`site-header__profile-item ${pathname === '/settings' ? 'is-active' : ''}`}
                    onClick={() => setProfileOpen(false)}
                  >
                    Settings
                  </Link>
                  {user ? (
                    <button
                      type="button"
                      role="menuitem"
                      className="site-header__profile-item site-header__profile-item--signout"
                      onClick={handleSignOut}
                    >
                      Sign out
                    </button>
                  ) : (
                    <>
                      <Link
                        href="/sign-in"
                        role="menuitem"
                        className={`site-header__profile-item ${pathname === '/sign-in' ? 'is-active' : ''}`}
                        onClick={() => setProfileOpen(false)}
                      >
                        Sign in
                      </Link>
                      <Link
                        href="/sign-up"
                        role="menuitem"
                        className={`site-header__profile-item ${pathname === '/sign-up' ? 'is-active' : ''}`}
                        onClick={() => setProfileOpen(false)}
                      >
                        Create account
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <CommunityChat />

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

          {ready && (
            <details className="site-header__drawer-profile">
              <summary className="site-header__drawer-link site-header__drawer-summary">
                <span className="eyebrow site-header__drawer-num">06</span>
                <span className="site-header__drawer-label">Profile</span>
              </summary>
              <div className="site-header__drawer-sub">
                <Link
                  href="/watchlist"
                  className={`site-header__drawer-sublink ${pathname === '/watchlist' ? 'is-active' : ''}`}
                  onClick={() => setDrawerOpen(false)}
                >
                  Watchlist
                </Link>
                <Link
                  href="/settings"
                  className={`site-header__drawer-sublink ${pathname === '/settings' ? 'is-active' : ''}`}
                  onClick={() => setDrawerOpen(false)}
                >
                  Settings
                </Link>
                {user ? (
                  <button
                    type="button"
                    className="site-header__drawer-sublink"
                    onClick={handleSignOut}
                  >
                    Sign out ({user.name.split(' ')[0]})
                  </button>
                ) : (
                  <>
                    <Link
                      href="/sign-in"
                      className={`site-header__drawer-sublink ${pathname === '/sign-in' ? 'is-active' : ''}`}
                      onClick={() => setDrawerOpen(false)}
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/sign-up"
                      className={`site-header__drawer-sublink ${pathname === '/sign-up' ? 'is-active' : ''}`}
                      onClick={() => setDrawerOpen(false)}
                    >
                      Create account
                    </Link>
                  </>
                )}
              </div>
            </details>
          )}
        </nav>
      </Drawer>
    </header>
  );
}
