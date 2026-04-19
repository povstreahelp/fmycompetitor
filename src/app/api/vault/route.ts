import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { addToVault, getVaultItems } from '@/lib/db';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const items = await getVaultItems(supabase);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { post, competitorHandle, platform } = await req.json();
  if (!post || !competitorHandle || !platform) {
    return NextResponse.json({ error: 'post, competitorHandle, platform required' }, { status: 400 });
  }
  try {
    await addToVault(supabase, user.id, post, competitorHandle, platform);
    return NextResponse.json({ success: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'save failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
