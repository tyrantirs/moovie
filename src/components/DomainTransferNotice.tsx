'use client';

import { useEffect, useState } from 'react';

const NOTICE_KEY = 'moovie:domainTransferNoticeDismissedAt';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function DomainTransferNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const dismissedAt = Number(localStorage.getItem(NOTICE_KEY) || 0);
      if (!dismissedAt || Date.now() - dismissedAt > DISMISS_TTL_MS) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(NOTICE_KEY, String(Date.now()));
    } catch {
      /* private mode — session dismissal still applies */
    }
    setVisible(false);
  };

  return (
    <div className="domain-transfer-notice" role="status">
      <p className="domain-transfer-notice__text">
        <strong>We&rsquo;re moving!</strong> Moovie is transferring to{' '}
        <a href="https://moovie.sbs">moovie.sbs</a> over the next day or two. The site may be briefly
        unavailable during the switch — if plays fail or pages act odd, wait a few minutes and
        refresh. Your account, watchlist and settings carry over; you may just need to sign in again
        on the new domain. Thanks for bearing with us!
      </p>
      <button type="button" className="domain-transfer-notice__close" onClick={dismiss} aria-label="Dismiss notice">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
    </div>
  );
}
