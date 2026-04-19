import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCompetitors, getProfile, saveBrief } from '@/lib/db';
import { generateWeeklyBrief } from '@/lib/gemini';
import { TIER_LIMITS } from '@/lib/supabase/types';

export const maxDuration = 60;

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const profile = await getProfile(supabase, user.id);
  const tier = profile?.tier ?? 'free';
  if (!TIER_LIMITS[tier].ai) {
    return NextResponse.json({ error: 'AI brief requires the Strategist plan or higher.' }, { status: 403 });
  }

  try {
    const competitors = await getCompetitors(supabase);
    if (!competitors.length) return NextResponse.json({ error: 'add a competitor first' }, { status: 400 });
    const brief = await generateWeeklyBrief(competitors, profile?.gemini_api_key);
    await saveBrief(supabase, user.id, 'brief', brief, competitors.map(c => c.id));
    return NextResponse.json({ brief });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'generation failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
