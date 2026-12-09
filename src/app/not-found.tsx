import React from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button } from '@/components/primitives';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="container-lm"
        style={{
          paddingBlock: 'clamp(5rem, 12vh, 9rem)',
          textAlign: 'center',
          maxWidth: '640px',
        }}
      >
        <p className="eyebrow" style={{ color: 'var(--ember)' }}>
          404 · Missing Reel
        </p>
        <h1 className="display" style={{ marginTop: 'var(--s-3)', marginBottom: 'var(--s-4)' }}>
          Off the marquee.
        </h1>
        <p style={{ color: 'var(--bone-300)', margin: '0 auto var(--s-6)' }}>
          This reel isn&apos;t in the archive. Head back to the front page or search the catalogue.
        </p>
        <div style={{ display: 'flex', gap: 'var(--s-3)', justifyContent: 'center' }}>
          <Button variant="primary" to="/">
            Back to Moovie
          </Button>
          <Link href="/search" className="lm-btn lm-btn--outline lm-btn--md">
            Search
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
