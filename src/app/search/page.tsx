import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchView } from '@/views/SearchView';

export const metadata: Metadata = {
  title: 'Search',
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <SearchView />
    </Suspense>
  );
}
