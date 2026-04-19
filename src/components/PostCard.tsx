'use client';

import { useState } from 'react';
import type { Post } from '@/lib/supabase/types';
import { formatNum, formatDateShort } from '@/lib/format';
import { useToast } from '@/components/Toast';

export default function PostCard({
  post, rank, competitorHandle, platform,
}: {
  post: Post; rank: number; competitorHandle: string; platform: string;
}) {
  const toast = useToast();
  const [imgFailed, setImgFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const isTop = rank <= 3;

  async function save() {
    setSaving(true);
    const res = await fetch('/api/vault', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ post, competitorHandle, platform }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      toast('Saved to vault!');
    } else {
      const e = await res.json();
      toast(e.error || 'Could not save', 'error');
    }
  }

  return (
    <div className={`post-card ${saved ? 'saved' : ''}`}>
      {post.thumbnail_url && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="post-thumb" src={post.thumbnail_url} alt="" loading="lazy" onError={() => setImgFailed(true)} />
      ) : (
        <div className="post-thumb-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
          </svg>
        </div>
      )}
      <span className={`post-rank ${isTop ? 'top' : ''}`}>#{rank}</span>
      {post.post_type && <span className="post-type-badge">{post.post_type}</span>}
      <div className="post-meta">
        <div className="post-metrics">
          {post.likes != null && <span>♥ {formatNum(post.likes)}</span>}
          {post.views != null && <span>▶ {formatNum(post.views)}</span>}
          {post.comments != null && <span>💬 {formatNum(post.comments)}</span>}
        </div>
        {post.posted_at && <div className="post-date">{formatDateShort(post.posted_at)}</div>}
        {post.caption && <div className="post-caption">{post.caption.substring(0, 60)}</div>}
      </div>
      <div className="post-actions">
        {post.post_url && (
          <a href={post.post_url} target="_blank" rel="noreferrer" className="post-action-btn">Open</a>
        )}
        <button className="post-action-btn save" onClick={save} disabled={saving || saved}>
          {saved ? '✓ Saved' : (saving ? '…' : 'Save')}
        </button>
      </div>
    </div>
  );
}
