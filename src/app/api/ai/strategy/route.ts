import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCompetitor, getAllPosts, getProfile, saveBrief } from '@/lib/db';
import { generateStrategy } from '@/lib/gemini';
import { TIER_LIMITS } from '@/lib/supabase/types';

export const maxDuration = 60;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { competitorId } = await req.json();
  if (!competitorId) return NextResponse.json({ error: 'competitorId required' }, { status: 400 });

  const profile = await getProfile(supabase, user.id);
  const tier = profile?.tier ?? 'free';
  if (!TIER_LIMITS[tier].ai) {
    return NextResponse.json({
      error: 'AI strategy requires the Strategist plan or higher.',
    }, { status: 403 });
  }

  try {
    const [competitor, posts] = await Promise.all([
      getCompetitor(supabase, competitorId),
      getAllPosts(supabase, competitorId),
    ]);
    const strategy = await generateStrategy(competitor, posts, profile?.gemini_api_key);
    await saveBrief(supabase, user.id, 'strategy', strategy, [competitorId]);
    return NextResponse.json({ strategy });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'generation failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
