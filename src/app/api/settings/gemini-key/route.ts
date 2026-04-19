import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { updateProfile } from '@/lib/db';

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { key } = await req.json();
  if (!key || typeof key !== 'string') {
    return NextResponse.json({ error: 'key required' }, { status: 400 });
  }

  await updateProfile(supabase, user.id, { gemini_api_key: key });
  return NextResponse.json({ success: true });
}
