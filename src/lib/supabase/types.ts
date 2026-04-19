export type Platform = 'instagram' | 'tiktok';

export interface Profile {
  id: string;
  email: string | null;
  tier: Tier;
  gemini_api_key: string | null;
  created_at: string;
}

export type Tier = 'free' | 'lurker' | 'strategist' | 'operator' | 'agency';

export interface Competitor {
  id: string;
  user_id: string;
  platform: Platform;
  handle: string;
  display_name: string | null;
  profile_pic_url: string | null;
  bio: string | null;
  followers: number | null;
  following: number | null;
  posts_count: number | null;
  is_verified: boolean;
  last_scraped_at: string | null;
  created_at: string;
}

export interface Snapshot {
  id: string;
  competitor_id: string;
  followers: number | null;
  following: number | null;
  posts_count: number | null;
  avg_likes: number | null;
  avg_comments: number | null;
  avg_views: number | null;
  engagement_rate: number | null;
  scraped_at: string;
}

export interface Post {
  id: string;
  competitor_id: string;
  platform_post_id: string;
  shortcode: string | null;
  post_url: string | null;
  post_type: string | null;
  thumbnail_url: string | null;
  media_url: string | null;
  caption: string | null;
  likes: number | null;
  comments: number | null;
  views: number | null;
  shares: number | null;
  saves: number | null;
  slide_count: number;
  posted_at: string | null;
  fetched_at: string;
}

export interface VaultItem {
  id: string;
  user_id: string;
  competitor_handle: string | null;
  platform: string | null;
  post_url: string | null;
  thumbnail_url: string | null;
  caption: string | null;
  likes: number | null;
  comments: number | null;
  views: number | null;
  post_type: string | null;
  saved_at: string;
}

export interface Brief {
  id: string;
  user_id: string;
  brief_type: string;
  content: string;
  competitor_ids: string[];
  created_at: string;
}

export const TIER_LIMITS: Record<Tier, {
  competitors: number;
  ai: boolean;
  vault: boolean;
  alerts: boolean;
  refreshInterval: string;
  label: string;
}> = {
  free:       { competitors: 1,  ai: false, vault: false, alerts: false, refreshInterval: 'manual', label: 'Free' },
  lurker:     { competitors: 1,  ai: false, vault: true,  alerts: false, refreshInterval: 'daily',  label: 'Lurker' },
  strategist: { competitors: 3,  ai: true,  vault: true,  alerts: true,  refreshInterval: 'daily',  label: 'Strategist' },
  operator:   { competitors: 10, ai: true,  vault: true,  alerts: true,  refreshInterval: '6h',     label: 'Operator' },
  agency:     { competitors: 50, ai: true,  vault: true,  alerts: true,  refreshInterval: '3h',     label: 'Agency' },
};
