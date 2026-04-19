import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { addCompetitor, getCompetitors, getProfile } from '@/lib/db';
import { TIER_LIMITS } from '@/lib/supabase/types';
import type { Platform } from '@/lib/supabase/types';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const competitors = await getCompetitors(supabase);
  return NextResponse.json({ competitors });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { platform, handle } = await req.json() as { platform: Platform; handle: string };
  if (!platform || !handle) {
    return NextResponse.json({ error: 'platform and handle required' }, { status: 400 });
  }

  const [profile, existing] = await Promise.all([
    getProfile(supabase, user.id),
    getCompetitors(supabase),
  ]);
  const tier = profile?.tier ?? 'free';
  const limit = TIER_LIMITS[tier].competitors;
  if (existing.length >= limit) {
    return NextResponse.json({
      error: `You've hit the ${limit}-competitor limit for the ${TIER_LIMITS[tier].label} plan.`,
    }, { status: 403 });
  }

  try {
    const competitor = await addCompetitor(supabase, user.id, platform, handle);
    return NextResponse.json({ competitor });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'failed to add competitor';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
