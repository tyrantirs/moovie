'use client';

import { useEffect, useState } from 'react';
import { OpenPanelComponent } from '@openpanel/nextjs';

// Public OpenPanel client IDs (safe in the browser). The matching
// client secret is server-only and must never be prefixed with
// NEXT_PUBLIC_ or shipped in client code.
// - moovie.fun  -> existing project
// - moovie.sbs  -> new project (bare + www + subdomains)
const FUN_CLIENT_ID =
  process.env.NEXT_PUBLIC_OPENPANEL_CLIENT_ID_FUN || '70042d8e-bf3f-4b80-a515-694957e34e16';
const SBS_CLIENT_ID =
  process.env.NEXT_PUBLIC_OPENPANEL_CLIENT_ID_SBS || 'e088e004-1411-4c81-9a17-889389c17e44';

export function OpenPanelAnalytics() {
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    setClientId(window.location.hostname.endsWith('.sbs') ? SBS_CLIENT_ID : FUN_CLIENT_ID);
  }, []);

  if (!clientId) return null;
  return <OpenPanelComponent clientId={clientId} trackScreenViews={true} />;
}
