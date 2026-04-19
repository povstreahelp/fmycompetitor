import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { getCompetitor, persistScrape } from '@/lib/db';
import { scrapeProfile } from '@/lib/apify';

export const maxDuration = 300; // 5 min — Apify runs can be slow

export async function POST(req: Request) {
  const t0 = Date.now();
  const log = (...args: unknown[]) => console.log('[scrape]', ...args);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    log('unauthorized request');
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { competitorId } = await req.json();
  if (!competitorId) {
    log('missing competitorId');
    return NextResponse.json({ error: 'competitorId required' }, { status: 400 });
  }

  let competitor;
  try {
    competitor = await getCompetitor(supabase, competitorId);
  } catch (e) {
    log('competitor lookup failed', competitorId, e);
    return NextResponse.json({ error: 'competitor not found' }, { status: 404 });
  }

  log(`START @${competitor.handle} (${competitor.platform}) user=${user.id}`);

  if (!process.env.APIFY_TOKEN) {
    log('APIFY_TOKEN is not set');
    return NextResponse.json({ error: 'server misconfigured: APIFY_TOKEN missing' }, { status: 500 });
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    log('SUPABASE_SERVICE_ROLE_KEY is not set');
    return NextResponse.json({ error: 'server misconfigured: SUPABASE_SERVICE_ROLE_KEY missing' }, { status: 500 });
  }

  try {
    log(`calling Apify actor for @${competitor.handle}...`);
    const result = await scrapeProfile(competitor.platform, competitor.handle);
    log(`Apify done @${competitor.handle}: ${result.posts.length} posts, profile=${!!result.profile}, elapsed=${Date.now() - t0}ms`);

    log('persisting to Supabase...');
    const admin = createAdminClient();
    await persistScrape(admin, competitor.id, result);
    log(`DONE @${competitor.handle} total=${Date.now() - t0}ms`);

    return NextResponse.json({
      success: true,
      postsCount: result.posts.length,
      stats: result.stats,
    });
  } catch (e) {
    const msg = formatError(e);
    log(`FAILED @${competitor.handle} after ${Date.now() - t0}ms:`, msg);
    log('full error object:', JSON.stringify(e, Object.getOwnPropertyNames(e), 2));
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

function formatError(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === 'object') {
    const obj = e as Record<string, unknown>;
    // Supabase PostgrestError shape: { message, code, details, hint }
    if (obj.message) {
      const parts = [String(obj.message)];
      if (obj.code)    parts.push(`code=${obj.code}`);
      if (obj.details) parts.push(`details=${obj.details}`);
      if (obj.hint)    parts.push(`hint=${obj.hint}`);
      return parts.join(' | ');
    }
    return JSON.stringify(e);
  }
  return String(e);
}
