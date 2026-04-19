import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN! });
const log = (...args: unknown[]) => console.log('[apify]', ...args);

// Actor IDs — change these if you switch providers.
const TIKTOK_ACTOR = 'clockworks/tiktok-scraper';
const INSTAGRAM_ACTOR = 'apify/instagram-scraper';

export interface NormalizedProfile {
  username: string;
  fullName: string;
  biography: string;
  profilePic: string;
  followers: number;
  following: number;
  postsCount: number;
  isVerified: boolean;
}

export interface NormalizedPost {
  id: string;
  shortcode: string;
  url: string;
  type: string;
  thumbnail: string;
  mediaUrl: string | null;
  caption: string;
  likes: number;
  comments: number;
  views: number | null;
  shares: number | null;
  saves: number | null;
  slideCount: number;
  timestamp: number; // unix seconds
}

export interface ScrapeResult {
  profile: NormalizedProfile | null;
  posts: NormalizedPost[];
  stats: {
    followers: number;
    following: number;
    postsCount: number;
    avgLikes: number;
    avgComments: number;
    avgViews: number;
    engagementRate: number;
  };
}

// ─── TikTok ────────────────────────────────────────────────────────

export async function scrapeTikTok(handle: string, maxPosts = 50): Promise<ScrapeResult> {
  const input = {
    profiles: [handle.replace(/^@/, '')],
    resultsPerPage: maxPosts,
    shouldDownloadVideos: false,
    shouldDownloadCovers: false,
    shouldDownloadSlideshowImages: false,
    profileScrapeSections: ['videos'],
    profileSorting: 'latest',
  };

  log(`tiktok: calling actor ${TIKTOK_ACTOR} for @${handle}`);
  const run = await client.actor(TIKTOK_ACTOR).call(input);
  log(`tiktok: run ${run.id} status=${run.status} dataset=${run.defaultDatasetId}`);
  const { items } = await client.dataset(run.defaultDatasetId).listItems();
  log(`tiktok: got ${items.length} items`);

  if (!items.length) {
    log('tiktok: empty dataset — actor may have failed silently or handle is invalid');
    return emptyResult();
  }

  // First item carries author info; we aggregate across all items.
  const first = items[0] as Record<string, unknown>;
  const authorMeta = first.authorMeta as Record<string, unknown> | undefined;

  const profile: NormalizedProfile | null = authorMeta ? {
    username: String(authorMeta.name || handle),
    fullName: String(authorMeta.nickName || ''),
    biography: String(authorMeta.signature || ''),
    profilePic: String(authorMeta.avatar || ''),
    followers: Number(authorMeta.fans || 0),
    following: Number(authorMeta.following || 0),
    postsCount: Number(authorMeta.video || 0),
    isVerified: Boolean(authorMeta.verified),
  } : null;

  const posts: NormalizedPost[] = items.map(rawItem => {
    const item = rawItem as Record<string, unknown>;
    const video = item.videoMeta as Record<string, unknown> | undefined;
    const id = String(item.id || '');
    return {
      id,
      shortcode: id,
      url: String(item.webVideoUrl || ''),
      type: 'video',
      thumbnail: String((video?.coverUrl ?? video?.originalCoverUrl ?? '') || ''),
      mediaUrl: (video?.downloadAddr as string) || (item.videoUrl as string) || null,
      caption: String(item.text || ''),
      likes: Number(item.diggCount || 0),
      comments: Number(item.commentCount || 0),
      views: Number(item.playCount || 0),
      shares: Number(item.shareCount || 0),
      saves: Number(item.collectCount || 0),
      slideCount: 0,
      timestamp: Number(item.createTimeISO
        ? Math.floor(new Date(item.createTimeISO as string).getTime() / 1000)
        : item.createTime || 0),
    };
  }).filter(p => p.id);

  return buildResult(profile, posts);
}

// ─── Instagram ─────────────────────────────────────────────────────

export async function scrapeInstagram(handle: string, maxPosts = 50): Promise<ScrapeResult> {
  const cleanHandle = handle.replace(/^@/, '');
  const url = `https://www.instagram.com/${cleanHandle}/`;

  // The `apify/instagram-scraper` actor's `details` mode caps at ~12 posts
  // (Instagram's own `latestPosts` limit). To get more, we run `posts` mode
  // in parallel and merge the results.
  log(`instagram: starting two parallel runs for @${cleanHandle} (details + posts)`);
  const [detailsRun, postsRun] = await Promise.all([
    client.actor(INSTAGRAM_ACTOR).call({
      directUrls: [url],
      resultsType: 'details',
      resultsLimit: 1,
    }),
    client.actor(INSTAGRAM_ACTOR).call({
      directUrls: [url],
      resultsType: 'posts',
      resultsLimit: maxPosts,
    }),
  ]);
  log(`instagram: details=${detailsRun.status}(${detailsRun.id}) posts=${postsRun.status}(${postsRun.id})`);

  const [detailsItems, postItems] = await Promise.all([
    client.dataset(detailsRun.defaultDatasetId).listItems().then(r => r.items),
    client.dataset(postsRun.defaultDatasetId).listItems().then(r => r.items),
  ]);
  log(`instagram: got details=${detailsItems.length} posts=${postItems.length}`);

  const first = detailsItems[0] as Record<string, unknown> | undefined;

  const profile: NormalizedProfile | null = first ? {
    username: String(first.username || cleanHandle),
    fullName: String(first.fullName || ''),
    biography: String(first.biography || ''),
    profilePic: String(first.profilePicUrlHD || first.profilePicUrl || ''),
    followers: Number(first.followersCount || 0),
    following: Number(first.followsCount || 0),
    postsCount: Number(first.postsCount || 0),
    isVerified: Boolean(first.verified),
  } : null;

  const posts: NormalizedPost[] = postItems.map(rawItem => {
    const p = rawItem as Record<string, unknown>;
    const shortcode = String(p.shortCode || p.id || '');
    return {
      id: String(p.id || shortcode),
      shortcode,
      url: String(p.url || (shortcode ? `https://www.instagram.com/p/${shortcode}/` : '')),
      type: String(p.type || 'Image').toLowerCase(),
      thumbnail: String(p.displayUrl || ''),
      mediaUrl: (p.videoUrl as string) || (p.displayUrl as string) || null,
      caption: String(p.caption || ''),
      likes: Number(p.likesCount || 0),
      comments: Number(p.commentsCount || 0),
      views: p.videoViewCount != null ? Number(p.videoViewCount)
           : p.videoPlayCount != null ? Number(p.videoPlayCount)
           : null,
      shares: null,
      saves: null,
      slideCount: Number(p.childPosts ? (p.childPosts as unknown[]).length : 0),
      timestamp: p.timestamp
        ? Math.floor(new Date(p.timestamp as string).getTime() / 1000)
        : 0,
    };
  }).filter(p => p.id);

  return buildResult(profile, posts);
}

// ─── helpers ───────────────────────────────────────────────────────

function emptyResult(): ScrapeResult {
  return {
    profile: null,
    posts: [],
    stats: { followers: 0, following: 0, postsCount: 0, avgLikes: 0, avgComments: 0, avgViews: 0, engagementRate: 0 },
  };
}

function buildResult(profile: NormalizedProfile | null, posts: NormalizedPost[]): ScrapeResult {
  const totalLikes    = posts.reduce((s, p) => s + (p.likes || 0), 0);
  const totalComments = posts.reduce((s, p) => s + (p.comments || 0), 0);
  const videoPosts    = posts.filter(p => p.views != null);
  const totalViews    = videoPosts.reduce((s, p) => s + (p.views || 0), 0);

  const avgLikes    = posts.length ? Math.round(totalLikes / posts.length) : 0;
  const avgComments = posts.length ? Math.round(totalComments / posts.length) : 0;
  const avgViews    = videoPosts.length ? Math.round(totalViews / videoPosts.length) : 0;
  const followers   = profile?.followers || 0;
  const engagementRate = followers > 0 && posts.length > 0
    ? Number((((totalLikes + totalComments) / posts.length) / followers * 100).toFixed(2))
    : 0;

  return {
    profile,
    posts,
    stats: {
      followers,
      following: profile?.following || 0,
      postsCount: profile?.postsCount || posts.length,
      avgLikes,
      avgComments,
      avgViews,
      engagementRate,
    },
  };
}

export async function scrapeProfile(platform: 'tiktok' | 'instagram', handle: string, maxPosts?: number) {
  return platform === 'tiktok'
    ? scrapeTikTok(handle, maxPosts)
    : scrapeInstagram(handle, maxPosts);
}
