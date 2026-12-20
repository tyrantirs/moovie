import React from 'react';
import type { Metadata } from 'next';
import { OpenPanelComponent } from '@openpanel/nextjs';
import '@/styles/globals.scss';
import { Providers } from '@/components/layout/Providers';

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
      <body>
        <OpenPanelComponent
          clientId="70042d8e-bf3f-4b80-a515-694957e34e16"
          trackScreenViews={true}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
