import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { persistScrape } from '@/lib/db';
import { scrapeProfile } from '@/lib/apify';
import type { Competitor } from '@/lib/supabase/types';

// Called by Vercel Cron. Must be protected so outsiders can't trigger runs.
// Vercel adds the `Authorization: Bearer ${CRON_SECRET}` header automatically
// when you configure `vercel.json`.
export const maxDuration = 300;

export async function GET(req: Request) {
  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data } = await admin.from('competitors').select('*');
  const competitors = (data || []) as Competitor[];

  const results: { handle: string; ok: boolean; error?: string }[] = [];

  for (const c of competitors) {
    try {
      const result = await scrapeProfile(c.platform, c.handle);
      await persistScrape(admin, c.id, result);
      results.push({ handle: c.handle, ok: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'unknown';
      results.push({ handle: c.handle, ok: false, error: msg });
    }
  }

  return NextResponse.json({ ran: results.length, results });
}
