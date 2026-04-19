'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { Competitor } from '@/lib/supabase/types';
import { useToast } from '@/components/Toast';

export default function SpyControls({
  competitors, selectedId, sortBy,
}: { competitors: Competitor[]; selectedId: string | undefined; sortBy: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [scraping, setScraping] = useState(false);

  function updateParams(updates: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) next.set(k, v);
    router.push(`/spy?${next.toString()}`);
  }

  async function scrape() {
    if (!selectedId) return toast('Select a competitor first', 'error');
    setScraping(true);
    toast('Scraping... (1-2 min)');
    const res = await fetch('/api/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitorId: selectedId }),
    });
    setScraping(false);
    if (res.ok) {
      const data = await res.json();
      toast(`Done — ${data.postsCount} posts`);
      router.refresh();
    } else {
      const e = await res.json();
      toast(`Failed: ${e.error || 'unknown'}`, 'error');
    }
  }

  return (
    <>
      <select
        className="spy-competitor-select" style={{ width: 200 }}
        value={selectedId || ''}
        onChange={e => updateParams({ c: e.target.value })}
      >
        <option value="">— Select competitor —</option>
        {competitors.map(c => (
          <option key={c.id} value={c.id}>@{c.handle} ({c.platform})</option>
        ))}
      </select>
      <select
        className="sort-select" style={{ width: 140 }}
        value={sortBy}
        onChange={e => updateParams({ sort: e.target.value })}
      >
        <option value="likes">Sort: Likes</option>
        <option value="comments">Sort: Comments</option>
        <option value="views">Sort: Views</option>
        <option value="posted_at">Sort: Date</option>
      </select>
      <button className="btn btn-ghost btn-sm" onClick={scrape} disabled={scraping || !selectedId}>
        {scraping ? 'Scraping...' : 'Scrape Now'}
      </button>
    </>
  );
}
