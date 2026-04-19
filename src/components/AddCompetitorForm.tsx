'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Platform } from '@/lib/supabase/types';
import { useToast } from '@/components/Toast';

export default function AddCompetitorForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [handle, setHandle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const clean = handle.replace(/^@/, '').trim();
    if (!clean) return setError('Enter a username.');
    setSubmitting(true);

    const res = await fetch('/api/competitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform, handle: clean }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to add competitor.');
      setSubmitting(false);
      return;
    }

    toast(`Added @${clean}! Scanning now...`);

    // Fire scrape in background — we don't await so the user can keep moving
    fetch('/api/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitorId: data.competitor.id }),
    }).then(async r => {
      if (r.ok) {
        toast(`@${clean} scraped successfully`, 'success');
        router.refresh();
      } else {
        const e = await r.json();
        toast(`Scrape failed: ${e.error || 'unknown'}`, 'error');
      }
    });

    setHandle('');
    setSubmitting(false);
    onDone?.();
    router.refresh();
  }

  return (
    <form className="add-comp-form" onSubmit={submit}>
      <h3>Add Competitor</h3>
      <div className="platform-select">
        <button type="button"
          className={`platform-btn ${platform === 'instagram' ? 'active ig' : ''}`}
          onClick={() => setPlatform('instagram')}>📸 Instagram</button>
        <button type="button"
          className={`platform-btn ${platform === 'tiktok' ? 'active tt' : ''}`}
          onClick={() => setPlatform('tiktok')}>🎵 TikTok</button>
      </div>
      <input
        className="handle-input"
        placeholder="@username"
        value={handle}
        onChange={e => setHandle(e.target.value)}
        autoComplete="off"
      />
      <div className="add-form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add & Scan'}
        </button>
        {onDone && (
          <button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button>
        )}
      </div>
      {error && <div className="form-error">{error}</div>}
    </form>
  );
}
