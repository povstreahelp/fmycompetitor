'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { VaultItem } from '@/lib/supabase/types';
import { formatNum } from '@/lib/format';
import { useToast } from '@/components/Toast';

export default function VaultGrid({ items }: { items: VaultItem[] }) {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState('all');

  const handles = useMemo(
    () => [...new Set(items.map(v => v.competitor_handle).filter(Boolean))] as string[],
    [items],
  );
  const visible = filter === 'all' ? items : items.filter(v => v.competitor_handle === filter);

  async function remove(id: string) {
    const res = await fetch(`/api/vault/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast('Removed from vault');
      router.refresh();
    } else {
      toast('Delete failed', 'error');
    }
  }

  return (
    <>
      <div className="vault-filter">
        <button className={`vault-filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          All ({items.length})
        </button>
        {handles.map(h => (
          <button key={h} className={`vault-filter-btn ${filter === h ? 'active' : ''}`} onClick={() => setFilter(h)}>
            @{h} ({items.filter(v => v.competitor_handle === h).length})
          </button>
        ))}
      </div>
      <div className="vault-grid">
        {visible.map(v => (
          <div key={v.id} className="post-card">
            {v.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="post-thumb" src={v.thumbnail_url} alt="" loading="lazy" />
            ) : (
              <div className="post-thumb-placeholder">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                </svg>
              </div>
            )}
            <div className="post-meta">
              <div style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 700, marginBottom: 3 }}>@{v.competitor_handle}</div>
              <div className="post-metrics">
                {v.likes != null && <span>♥ {formatNum(v.likes)}</span>}
                {v.views != null && <span>▶ {formatNum(v.views)}</span>}
              </div>
              {v.caption && <div className="post-caption">{v.caption.substring(0, 60)}</div>}
            </div>
            <div className="post-actions">
              {v.post_url && (
                <a className="post-action-btn" href={v.post_url} target="_blank" rel="noreferrer">Open</a>
              )}
              <button className="post-action-btn" style={{ color: '#F87171' }} onClick={() => remove(v.id)}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
