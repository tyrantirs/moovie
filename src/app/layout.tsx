import React from 'react';
import type { Metadata } from 'next';
import { OpenPanelComponent } from '@openpanel/nextjs';
import '@/styles/globals.scss';
import { Providers } from '@/components/layout/Providers';
import { ChunkReloadGuard } from '@/components/ChunkReloadGuard';
import { DomainTransferNotice } from '@/components/DomainTransferNotice';

export const metadata: Metadata = {
  title: {
    default: 'Moovie — A Cinema Periodical',
    template: '%s · Moovie',
  },
  description:
    'An editorial-feeling streaming UI for movies, TV, and the people who make them — built on TMDB.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@200,300,400,500,600,700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <OpenPanelComponent
          clientId="70042d8e-bf3f-4b80-a515-694957e34e16"
          trackScreenViews={true}
        />
        <ChunkReloadGuard />
        <DomainTransferNotice />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
