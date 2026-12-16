import React from 'react';
import Link from 'next/link';

interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

interface FooterCol {
  title: string;
  links: FooterLink[];
}

const columns: FooterCol[] = [
  {
    title: 'Browse',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Movies', href: '/movies' },
      { label: 'TV Shows', href: '/tv-shows' },
      { label: 'Actors', href: '/actors' },
      { label: 'Watchlist', href: '/watchlist' },
      { label: 'Watch Together', href: '/watch-together' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Search', href: '/search' },
      { label: 'Settings', href: '/settings' },
      { label: 'TMDB', href: 'https://www.themoviedb.org/', external: true },
    ],
  },
];

export function SiteFooter() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.toLocaleString('en-US', { month: 'long' });
  const volume = String(year - 2024 + 1).padStart(2, '0');

  const start = new Date(year, 0, 1);
  const diff = (now.getTime() - start.getTime()) / 86400000;
  const issue = String(Math.ceil((diff + start.getDay() + 1) / 7)).padStart(2, '0');

  return (
    <footer className="site-footer">
      <div className="container-lm">
        <div className="site-footer__masthead">
          <div className="site-footer__logo" aria-hidden="true">
            <span className="site-footer__wordmark">Moovie</span>
          </div>

          <div className="site-footer__issue">
            <span className="eyebrow">Vol. {volume}</span>
            <span className="site-footer__sep" aria-hidden="true">·</span>
            <span className="eyebrow">Issue {issue}</span>
            <span className="site-footer__sep" aria-hidden="true">·</span>
            <span className="eyebrow">
              {month} {year}
            </span>
          </div>
        </div>

        <h2 className="site-footer__statement">
          <span className="site-footer__statement-lede">A cinema-first streaming journal</span>
          <span className="site-footer__statement-body">
            Curating films &amp; shows with editorial intent &mdash;{' '}
            <em>brought to you from the stacks</em>.
          </span>
        </h2>

        <hr className="hairline site-footer__rule" />

        <div className="site-footer__cols">
          {columns.map((col) => (
            <nav key={col.title} className="site-footer__col" aria-label={col.title}>
              <h3 className="eyebrow site-footer__col-title">{col.title}</h3>
              <ul className="site-footer__list">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="site-footer__link"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className="site-footer__link">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="site-footer__col site-footer__col--wide">
            <h3 className="eyebrow site-footer__col-title">Colophon</h3>
            <p className="site-footer__colophon">
              Metadata &amp; artwork powered by{' '}
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="site-footer__inline-link"
              >
                TMDB
              </a>
              . This product uses the TMDB API but is not endorsed or certified by TMDB.
            </p>
            <p className="site-footer__colophon">
              Streaming sources are provided by third-party embeds. Moovie does not host, upload, or
              store any video content.
            </p>
          </div>
        </div>

        <hr className="hairline site-footer__rule" />

        <div className="site-footer__meta">
          <span className="meta">&copy; {year} Moovie</span>
        </div>
      </div>
    </footer>
  );
}
