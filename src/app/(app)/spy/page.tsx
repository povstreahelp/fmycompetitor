import { createClient } from '@/lib/supabase/server';
import { getCompetitors, getTopPosts } from '@/lib/db';
import { formatNum } from '@/lib/format';
import PostCard from '@/components/PostCard';
import SpyControls from './SpyControls';
import type { Post } from '@/lib/supabase/types';

type SortKey = 'likes' | 'comments' | 'views' | 'posted_at';

const VALID_SORTS: SortKey[] = ['likes', 'comments', 'views', 'posted_at'];

export default async function SpyPage({
  searchParams,
}: { searchParams: Promise<{ c?: string; sort?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const competitors = await getCompetitors(supabase);

  const selectedId = sp.c && competitors.find(c => c.id === sp.c) ? sp.c : competitors[0]?.id;
  const competitor = competitors.find(c => c.id === selectedId);
  const sortBy: SortKey = VALID_SORTS.includes(sp.sort as SortKey) ? sp.sort as SortKey : 'likes';

  const posts: Post[] = competitor ? await getTopPosts(supabase, competitor.id, sortBy, 100) : [];

  const totalLikes = posts.reduce((s, p) => s + (p.likes || 0), 0);
  const totalComments = posts.reduce((s, p) => s + (p.comments || 0), 0);
  const videoPosts = posts.filter(p => p.views);
  const totalViews = videoPosts.reduce((s, p) => s + (p.views || 0), 0);
  const avgLikes = posts.length ? Math.round(totalLikes / posts.length) : 0;
  const avgViews = videoPosts.length ? Math.round(totalViews / videoPosts.length) : 0;
  const followers = competitor?.followers || 0;
  const avgEr = followers > 0 && posts.length > 0
    ? (((totalLikes + totalComments) / posts.length) / followers * 100).toFixed(2)
    : '0';

  return (
    <>
      <div className="view-header">
        <div>
          <h1>Spy Mode</h1>
          <p>{competitor ? `@${competitor.handle} — ${competitor.platform}` : 'Select a competitor'}</p>
        </div>
        <div className="view-header-actions">
          <SpyControls competitors={competitors} selectedId={selectedId} sortBy={sortBy} />
        </div>
      </div>
      <div className="view-body">
        {!competitor ? (
          <div className="empty-state">
            <h3>No competitors yet</h3>
            <p>Add a competitor on the Overview page first.</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <h3>No posts yet</h3>
            <p>Click &quot;Scrape Now&quot; on the Overview card for @{competitor.handle}.</p>
          </div>
        ) : (
          <>
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-label">Total Posts</div>
                <div className="metric-value">{posts.length}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Avg Likes</div>
                <div className="metric-value">{formatNum(avgLikes)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Avg Views</div>
                <div className="metric-value">{videoPosts.length ? formatNum(avgViews) : '—'}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Eng. Rate</div>
                <div className="metric-value">{avgEr}%</div>
              </div>
            </div>
            <div className="section-label">{posts.length} posts sorted by {sortBy}</div>
            <div className="posts-grid">
              {posts.map((p, i) => (
                <PostCard
                  key={p.id} post={p} rank={i + 1}
                  competitorHandle={competitor.handle}
                  platform={competitor.platform}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
