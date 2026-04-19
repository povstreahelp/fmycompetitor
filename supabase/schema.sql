-- ============================================================
-- FMC — Supabase Schema
-- Run this once in the Supabase SQL editor.
-- ============================================================

-- ---- profiles (one row per user) ----
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  tier text not null default 'free',
  gemini_api_key text,
  created_at timestamptz not null default now()
);

-- ---- competitors ----
create table if not exists public.competitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('instagram', 'tiktok')),
  handle text not null,
  display_name text,
  profile_pic_url text,
  bio text,
  followers bigint,
  following bigint,
  posts_count bigint,
  is_verified boolean default false,
  last_scraped_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, platform, handle)
);

create index if not exists competitors_user_idx on public.competitors(user_id);

-- ---- snapshots (historical stats) ----
create table if not exists public.snapshots (
  id uuid primary key default gen_random_uuid(),
  competitor_id uuid not null references public.competitors(id) on delete cascade,
  followers bigint,
  following bigint,
  posts_count bigint,
  avg_likes bigint,
  avg_comments bigint,
  avg_views bigint,
  engagement_rate numeric(6,2),
  scraped_at timestamptz not null default now()
);

create index if not exists snapshots_competitor_idx on public.snapshots(competitor_id, scraped_at desc);

-- ---- posts ----
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  competitor_id uuid not null references public.competitors(id) on delete cascade,
  platform_post_id text not null,
  shortcode text,
  post_url text,
  post_type text,
  thumbnail_url text,
  media_url text,
  caption text,
  likes bigint,
  comments bigint,
  views bigint,
  shares bigint,
  saves bigint,
  slide_count integer default 0,
  posted_at timestamptz,
  fetched_at timestamptz not null default now(),
  unique (competitor_id, platform_post_id)
);

create index if not exists posts_competitor_idx on public.posts(competitor_id, posted_at desc);
create index if not exists posts_likes_idx on public.posts(competitor_id, likes desc);

-- ---- vault (saved posts) ----
create table if not exists public.vault (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  competitor_handle text,
  platform text,
  post_url text,
  thumbnail_url text,
  caption text,
  likes bigint,
  comments bigint,
  views bigint,
  post_type text,
  saved_at timestamptz not null default now()
);

create index if not exists vault_user_idx on public.vault(user_id, saved_at desc);

-- ---- briefs (AI strategy outputs) ----
create table if not exists public.briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brief_type text not null,
  content text not null,
  competitor_ids uuid[] default '{}',
  created_at timestamptz not null default now()
);

create index if not exists briefs_user_idx on public.briefs(user_id, created_at desc);

-- ============================================================
-- Row-Level Security
-- ============================================================
alter table public.profiles   enable row level security;
alter table public.competitors enable row level security;
alter table public.snapshots   enable row level security;
alter table public.posts       enable row level security;
alter table public.vault       enable row level security;
alter table public.briefs      enable row level security;

-- profiles: users can see/update their own row only
drop policy if exists "profiles self" on public.profiles;
create policy "profiles self" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- competitors: users can see/manage only their own
drop policy if exists "competitors self" on public.competitors;
create policy "competitors self" on public.competitors
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- snapshots: accessible via parent competitor
drop policy if exists "snapshots via competitor" on public.snapshots;
create policy "snapshots via competitor" on public.snapshots
  for all using (
    exists (select 1 from public.competitors c where c.id = competitor_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.competitors c where c.id = competitor_id and c.user_id = auth.uid())
  );

-- posts: accessible via parent competitor
drop policy if exists "posts via competitor" on public.posts;
create policy "posts via competitor" on public.posts
  for all using (
    exists (select 1 from public.competitors c where c.id = competitor_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.competitors c where c.id = competitor_id and c.user_id = auth.uid())
  );

-- vault: users can see/manage only their own
drop policy if exists "vault self" on public.vault;
create policy "vault self" on public.vault
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- briefs: users can see/manage only their own
drop policy if exists "briefs self" on public.briefs;
create policy "briefs self" on public.briefs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- Auto-create profile row on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, tier)
  values (new.id, new.email, 'free')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
