'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Drawer } from '@/components/primitives';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { CommunityChat } from '@/components/chat/CommunityChat';
import { WatchTogetherIcon } from '@/components/svg/Icons';
import { fetchMultiSearch } from '@/lib/api/search';

interface NavItem {
  label: string;
  path: string;
  match: (p: string) => boolean;
  num: number;
}

interface MobileSearchResult {
  id: number;
  type: 'movie' | 'tv' | 'person';
  title: string;
  subtitle: string;
  imagePath: string | null;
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
  const router = useRouter();
  const { openPalette } = useCommandPalette();
  const { user, ready, signOut } = useAuth();
  const { addToast } = useToast();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
  const [mobileSearchResults, setMobileSearchResults] = useState<MobileSearchResult[]>([]);
  const [mobileSearchLoading, setMobileSearchLoading] = useState(false);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const ignoreSearchUntilRef = useRef(0);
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
    let wasFullscreen = Boolean(document.fullscreenElement);
    const onFullscreenChange = () => {
      const isFullscreen = Boolean(document.fullscreenElement);
      if (wasFullscreen && !isFullscreen) ignoreSearchUntilRef.current = Date.now() + 450;
      wasFullscreen = isFullscreen;
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    setProfileOpen(false);
    setHelpOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const focusTimer = window.setTimeout(() => mobileSearchRef.current?.focus(), 80);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileSearchOpen]);

  useEffect(() => {
    const term = mobileSearchQuery.trim();
    let cancelled = false;
    if (!mobileSearchOpen || term.length < 2) {
      setMobileSearchResults([]);
      setMobileSearchLoading(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setMobileSearchLoading(true);
      try {
        const result = await fetchMultiSearch(term);
        if (cancelled) return;
        setMobileSearchResults([
          ...result.movies.slice(0, 4).map((item) => ({ id: item.id, type: 'movie' as const, title: item.title || item.original_title || 'Untitled', subtitle: 'Movie', imagePath: item.poster_path })),
          ...result.tv.slice(0, 4).map((item) => ({ id: item.id, type: 'tv' as const, title: item.name || item.original_name || 'Untitled', subtitle: 'Series', imagePath: item.poster_path })),
          ...result.people.slice(0, 2).map((item) => ({ id: item.id, type: 'person' as const, title: item.name, subtitle: item.known_for_department || 'Person', imagePath: item.profile_path })),
        ]);
      } catch {
        if (!cancelled) setMobileSearchResults([]);
      } finally {
        if (!cancelled) setMobileSearchLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mobileSearchOpen, mobileSearchQuery]);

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

  const submitMobileSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = mobileSearchQuery.trim();
    if (!term) return;
    setMobileSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const openMobileSearchResult = (item: MobileSearchResult) => {
    setMobileSearchOpen(false);
    const route = item.type === 'movie' ? `/movie/${item.id}` : item.type === 'tv' ? `/tv-show/${item.id}` : `/actor/${item.id}`;
    router.push(route);
  };

  const openMobileSearchSafely = () => {
    if (Date.now() < ignoreSearchUntilRef.current) return;
    setMobileSearchOpen(true);
  };

  return (
    <>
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
                className={`site-header__icon-btn site-header__profile-btn ${profileOpen ? 'is-open' : ''}`}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label={user ? `${user.name} profile` : 'Profile'}
                onClick={() => setProfileOpen((open) => !open)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.3" />
                  <path d="M5.5 20a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
                </svg>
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
                    className={`site-header__profile-item site-header__profile-item--settings ${pathname === '/settings' ? 'is-active' : ''}`}
                    onClick={() => setProfileOpen(false)}
                  >
                    Settings
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="site-header__profile-item"
                    aria-expanded={helpOpen}
                    onClick={() => setHelpOpen((open) => !open)}
                  >
                    Help
                  </button>
                  {helpOpen && (
                    <div className="site-header__help" role="region" aria-label="Help and support">
                      {user?.userCode ? (
                        <>
                          <span className="site-header__help-label">Your unique user ID</span>
                          <code>{user.userCode}</code>
                          <p>Give this code to a moderator when asking for help with an issue.</p>
                        </>
                      ) : (
                        <p>Sign in to view your unique user ID. Give it to a moderator when asking for help with an issue.</p>
                      )}
                    </div>
                  )}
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
              className={`site-header__drawer-link ${item.label === 'Watch Together' ? 'site-header__drawer-link--watch-together' : ''} ${item.match(pathname) ? 'is-active' : ''}`}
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
                <div className="site-header__drawer-help">
                  <strong>Help</strong>
                  {user?.userCode ? <code>{user.userCode}</code> : null}
                  <p>{user?.userCode
                    ? 'Give this unique ID to a moderator when asking for help with an issue.'
                    : 'Sign in to view your unique user ID. Give it to a moderator when asking for help with an issue.'}</p>
                </div>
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
                  </>
                )}
              </div>
            </details>
          )}
        </nav>
      </Drawer>
    </header>

    <nav className="mobile-bottom-nav" aria-label="Main navigation">
      {primaryNav.slice(0, 3).map((item, index) => (
        <Link
          key={item.path}
          href={item.path}
          className={`mobile-bottom-nav__link ${item.match(pathname) ? 'is-active' : ''}`}
          aria-current={item.match(pathname) ? 'page' : undefined}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {index === 0 ? <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></> : index === 1 ? <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m10 9 5 3-5 3z" /></> : <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M8 4v16M16 4v16M3 9h5m-5 6h5m8-6h5m-5 6h5" /></>}
          </svg>
          <span>{item.label}</span>
        </Link>
      ))}
      <Link
        href="/watch-together"
        className={`mobile-bottom-nav__link mobile-bottom-nav__link--watch-together ${pathname.startsWith('/watch-together') ? 'is-active' : ''}`}
        aria-current={pathname.startsWith('/watch-together') ? 'page' : undefined}
        aria-label="Watch Together"
      >
        <WatchTogetherIcon size={21} />
        <span>W2G</span>
      </Link>
      <button type="button" className={`mobile-bottom-nav__link ${mobileSearchOpen ? 'is-active' : ''}`} onClick={openMobileSearchSafely} onMouseEnter={openMobileSearchSafely} onFocus={openMobileSearchSafely} aria-label="Search" aria-expanded={mobileSearchOpen}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <span>Search</span>
      </button>
    </nav>
    {mobileSearchOpen && (
      <>
      <button type="button" className="mobile-search-backdrop" aria-label="Close search" onClick={() => setMobileSearchOpen(false)} />
      <form className="mobile-search" role="search" aria-label="Search titles" onSubmit={submitMobileSearch}>
        <svg className="mobile-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          ref={mobileSearchRef}
          type="search"
          value={mobileSearchQuery}
          onChange={(event) => setMobileSearchQuery(event.target.value)}
          placeholder="Find your next watch…"
          aria-label="Search movies and shows"
        />
        <button type="button" className="mobile-search__close" aria-label="Close search" onClick={() => setMobileSearchOpen(false)}>×</button>
      </form>
      {(mobileSearchLoading || mobileSearchResults.length > 0) && (
        <div className="mobile-search-results" role="listbox" aria-label="Live search results" aria-busy={mobileSearchLoading}>
          {mobileSearchLoading && <p className="mobile-search-results__status">Searching…</p>}
          {mobileSearchResults.map((item) => (
            <button type="button" role="option" className="mobile-search-result" key={`${item.type}-${item.id}`} onClick={() => openMobileSearchResult(item)}>
              <span className="mobile-search-result__poster">
                {item.imagePath ? <img src={`https://image.tmdb.org/t/p/w92${item.imagePath}`} alt="" /> : <span aria-hidden="true">{item.title.slice(0, 1)}</span>}
              </span>
              <span className="mobile-search-result__copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
            </button>
          ))}
        </div>
      )}
      </>
    )}
    </>
  );
}
