'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Competitor } from '@/lib/supabase/types';
import { formatNum, timeAgo } from '@/lib/format';
import { useToast } from '@/components/Toast';

export default function CompetitorCard({ c }: { c: Competitor }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const platform = c.platform === 'instagram' ? 'ig' : 'tt';
  const initial = (c.handle || '?').charAt(0).toUpperCase();
  const lastScraped = c.last_scraped_at ? `Updated ${timeAgo(c.last_scraped_at)}` : 'Not yet scraped';

  async function remove() {
    if (!confirm('Remove this competitor? All their post data will be deleted.')) return;
    setBusy(true);
    const res = await fetch(`/api/competitors/${c.id}`, { method: 'DELETE' });
    setBusy(false);
    if (res.ok) {
      toast('Competitor removed');
      router.refresh();
    } else {
      toast('Delete failed', 'error');
    }
  }

  async function scrape() {
    setBusy(true);
    toast(`Scraping @${c.handle}... (this can take 1-2 minutes)`);
    const res = await fetch('/api/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitorId: c.id }),
    });
    setBusy(false);
    if (res.ok) {
      const data = await res.json();
      toast(`@${c.handle} done — ${data.postsCount} posts`);
      router.refresh();
    } else {
      const e = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      console.error('[scrape] failed:', res.status, e);
      toast(`Failed: ${e.error || 'unknown'}`, 'error');
    }
  }

  return (
    <div className="competitor-card">
      <span className={`platform-badge ${platform}`}>{c.platform === 'instagram' ? 'IG' : 'TT'}</span>
      <div className="comp-header">
        <div className="comp-avatar">
          {c.profile_pic_url && !imgFailed
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={c.profile_pic_url} alt="" onError={() => setImgFailed(true)} />
            : initial}
        </div>
        <div>
          <div className="comp-name">{c.display_name || c.handle}</div>
          <div className="comp-handle">@{c.handle}</div>
        </div>
      </div>
      <div className="comp-stats">
        <div className="comp-stat">
          <div className="comp-stat-val">{formatNum(c.followers)}</div>
          <div className="comp-stat-lbl">Followers</div>
        </div>
        <div className="comp-stat">
          <div className="comp-stat-val">{formatNum(c.posts_count)}</div>
          <div className="comp-stat-lbl">Posts</div>
        </div>
      </div>
      <div className="comp-footer">
        <Link href={`/spy?c=${c.id}`} className="btn btn-ghost btn-sm">Spy</Link>
        <Link href={`/attack?c=${c.id}`} className="btn btn-ghost btn-sm">Attack</Link>
        <button onClick={scrape} disabled={busy} className="btn btn-ghost btn-sm btn-icon" title="Scrape now">⟳</button>
        <button onClick={remove} disabled={busy} className="btn btn-danger btn-sm btn-icon" title="Remove">✕</button>
      </div>
      <div className="comp-last-scraped">{lastScraped}</div>
    </div>
  );
}
