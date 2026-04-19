import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type {
  Competitor, Platform, Post, Snapshot, VaultItem, Brief, Profile,
} from '@/lib/supabase/types';
import type { ScrapeResult } from '@/lib/apify';

// Convert a Supabase PostgrestError (plain object) into a real Error so it
// serializes cleanly across server/client boundaries.
function dbError(e: PostgrestError, label: string): Error {
  const parts = [label, e.message];
  if (e.code)    parts.push(`code=${e.code}`);
  if (e.details) parts.push(`details=${e.details}`);
  if (e.hint)    parts.push(`hint=${e.hint}`);
  return new Error(parts.join(' | '));
}

// All queries take a Supabase client as the first arg so they work in both
// server components and client components without duplication.

// ─── Profile ───────────────────────────────────────────────────────

export async function getProfile(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from('profiles').select('*').eq('id', userId).single();
  return data as Profile | null;
}

export async function updateProfile(
  supabase: SupabaseClient,
  userId: string,
  updates: Partial<Profile>,
) {
  const { error } = await supabase
    .from('profiles').update(updates).eq('id', userId);
  if (error) throw dbError(error, 'updateProfile');
}

// ─── Competitors ───────────────────────────────────────────────────

export async function getCompetitors(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('competitors').select('*').order('created_at', { ascending: false });
  if (error) throw dbError(error, 'getCompetitors');
  return (data || []) as Competitor[];
}

export async function getCompetitor(supabase: SupabaseClient, id: string) {
  const { data, error } = await supabase
    .from('competitors').select('*').eq('id', id).single();
  if (error) throw dbError(error, 'getCompetitor');
  return data as Competitor;
}

export async function addCompetitor(
  supabase: SupabaseClient,
  userId: string,
  platform: Platform,
  handle: string,
) {
  const clean = handle.replace(/^@/, '').toLowerCase().trim();
  const { data, error } = await supabase
    .from('competitors')
    .insert({ user_id: userId, platform, handle: clean })
    .select().single();
  if (error) {
    if (error.code === '23505') throw new Error('Already tracking this competitor');
    throw dbError(error, 'addCompetitor');
  }
  return data as Competitor;
}

export async function removeCompetitor(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from('competitors').delete().eq('id', id);
  if (error) throw dbError(error, 'removeCompetitor');
}

// ─── Posts ─────────────────────────────────────────────────────────

export async function getTopPosts(
  supabase: SupabaseClient,
  competitorId: string,
  sortBy: 'likes' | 'comments' | 'views' | 'shares' | 'saves' | 'posted_at' = 'likes',
  limit = 100,
) {
  const { data, error } = await supabase
    .from('posts').select('*')
    .eq('competitor_id', competitorId)
    .order(sortBy, { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw dbError(error, 'getTopPosts');
  return (data || []) as Post[];
}

export async function getAllPosts(supabase: SupabaseClient, competitorId: string) {
  const { data, error } = await supabase
    .from('posts').select('*')
    .eq('competitor_id', competitorId)
    .order('posted_at', { ascending: false, nullsFirst: false });
  if (error) throw dbError(error, 'getAllPosts');
  return (data || []) as Post[];
}

// ─── Vault ─────────────────────────────────────────────────────────

export async function getVaultItems(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('vault').select('*').order('saved_at', { ascending: false });
  if (error) throw dbError(error, 'getVaultItems');
  return (data || []) as VaultItem[];
}

export async function addToVault(
  supabase: SupabaseClient,
  userId: string,
  post: Post,
  competitorHandle: string,
  platform: string,
) {
  const { error } = await supabase.from('vault').insert({
    user_id: userId,
    competitor_handle: competitorHandle,
    platform,
    post_url: post.post_url,
    thumbnail_url: post.thumbnail_url,
    caption: (post.caption || '').slice(0, 2000),
    likes: post.likes,
    comments: post.comments,
    views: post.views,
    post_type: post.post_type,
  });
  if (error) throw dbError(error, 'addToVault');
}

export async function removeFromVault(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from('vault').delete().eq('id', id);
  if (error) throw dbError(error, 'removeFromVault');
}

// ─── Briefs ────────────────────────────────────────────────────────

export async function saveBrief(
  supabase: SupabaseClient,
  userId: string,
  briefType: string,
  content: string,
  competitorIds: string[] = [],
) {
  const { data, error } = await supabase.from('briefs').insert({
    user_id: userId, brief_type: briefType, content, competitor_ids: competitorIds,
  }).select().single();
  if (error) throw dbError(error, 'saveBrief');
  return data as Brief;
}

export async function getLatestBrief(
  supabase: SupabaseClient,
  briefType: string,
  competitorId?: string,
) {
  let q = supabase
    .from('briefs').select('*').eq('brief_type', briefType)
    .order('created_at', { ascending: false }).limit(1);
  if (competitorId) q = q.contains('competitor_ids', [competitorId]);
  const { data } = await q;
  return (data?.[0] as Brief) || null;
}

// ─── Snapshots ─────────────────────────────────────────────────────

export async function getSnapshots(
  supabase: SupabaseClient,
  competitorId: string,
  days = 30,
) {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data, error } = await supabase
    .from('snapshots').select('*')
    .eq('competitor_id', competitorId)
    .gte('scraped_at', since)
    .order('scraped_at', { ascending: true });
  if (error) throw dbError(error, 'getSnapshots');
  return (data || []) as Snapshot[];
}

// ─── Persist a scrape result (service-role writes) ─────────────────

export async function persistScrape(
  adminSupabase: SupabaseClient,
  competitorId: string,
  result: ScrapeResult,
) {
  const log = (...args: unknown[]) => console.log('[persistScrape]', ...args);

  // Update competitor profile
  log('updating competitor row', competitorId);
  const updatePayload = result.profile ? {
    display_name:    result.profile.fullName || result.profile.username,
    profile_pic_url: result.profile.profilePic,
    bio:             result.profile.biography,
    followers:       result.profile.followers,
    following:       result.profile.following,
    posts_count:     result.profile.postsCount,
    is_verified:     result.profile.isVerified,
    last_scraped_at: new Date().toISOString(),
  } : { last_scraped_at: new Date().toISOString() };

  const compUpd = await adminSupabase.from('competitors')
    .update(updatePayload).eq('id', competitorId);
  if (compUpd.error) { log('competitor update failed', compUpd.error); throw dbError(compUpd.error, 'persistScrape/competitor'); }

  // Snapshot
  log('inserting snapshot');
  const snapIns = await adminSupabase.from('snapshots').insert({
    competitor_id: competitorId,
    followers:       result.stats.followers,
    following:       result.stats.following,
    posts_count:     result.stats.postsCount,
    avg_likes:       result.stats.avgLikes,
    avg_comments:    result.stats.avgComments,
    avg_views:       result.stats.avgViews,
    engagement_rate: result.stats.engagementRate,
  });
  if (snapIns.error) { log('snapshot insert failed', snapIns.error); throw dbError(snapIns.error, 'persistScrape/snapshot'); }

  // Posts — upsert on (competitor_id, platform_post_id)
  if (result.posts.length) {
    log(`upserting ${result.posts.length} posts`);
    const rows = result.posts.map(p => ({
      competitor_id: competitorId,
      platform_post_id: p.id,
      shortcode: p.shortcode,
      post_url: p.url,
      post_type: p.type,
      thumbnail_url: p.thumbnail,
      media_url: p.mediaUrl,
      caption: (p.caption || '').slice(0, 2000),
      likes: p.likes,
      comments: p.comments,
      views: p.views,
      shares: p.shares,
      saves: p.saves,
      slide_count: p.slideCount,
      posted_at: p.timestamp ? new Date(p.timestamp * 1000).toISOString() : null,
    }));
    const postsUp = await adminSupabase
      .from('posts').upsert(rows, { onConflict: 'competitor_id,platform_post_id' });
    if (postsUp.error) { log('posts upsert failed', postsUp.error); throw dbError(postsUp.error, 'persistScrape/posts'); }
  }
  log('done');
}
