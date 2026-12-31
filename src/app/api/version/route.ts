import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

// Reports the currently deployed build id so clients can detect a
// stale page (cached HTML / open tab from a previous deploy) and
// reload into the current build automatically.
export const dynamic = 'force-dynamic';

export async function GET() {
  let buildId: string | null = null;
  try {
    buildId = (await fs.promises.readFile(path.join(process.cwd(), '.next', 'BUILD_ID'), 'utf8')).trim() || null;
  } catch {
    buildId = null;
  }
  return NextResponse.json(
    { buildId },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'CDN-Cache-Control': 'no-store',
        'Cloudflare-CDN-Cache-Control': 'no-store',
      },
    },
  );
}
