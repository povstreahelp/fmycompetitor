'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Competitor } from '@/lib/supabase/types';
import { markdownToHtml } from '@/lib/format';
import { useToast } from '@/components/Toast';

export default function AttackPane({
  competitors, selectedId, initialStrategy,
}: { competitors: Competitor[]; selectedId: string; initialStrategy: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [strategy, setStrategy] = useState<string | null>(initialStrategy);
  const [loading, setLoading] = useState(false);

  const competitor = competitors.find(c => c.id === selectedId);

  async function generate() {
    if (!competitor) return toast('Select a competitor first', 'error');
    setLoading(true);
    setStrategy(null);
    const res = await fetch('/api/ai/strategy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitorId: competitor.id }),
    });
    setLoading(false);
    if (!res.ok) {
      const e = await res.json();
      toast(e.error || 'generation failed', 'error');
      return;
    }
    const { strategy } = await res.json();
    setStrategy(strategy);
  }

  function regenerate() {
    setStrategy(null);
  }

  return (
    <div className="attack-container">
      <div style={{ marginBottom: 20 }}>
        <select
          className="spy-competitor-select" style={{ width: 260 }}
          value={selectedId}
          onChange={e => {
            setStrategy(null);
            router.push(e.target.value ? `/attack?c=${e.target.value}` : '/attack');
          }}
        >
          <option value="">— Select competitor —</option>
          {competitors.map(c => (
            <option key={c.id} value={c.id}>@{c.handle} ({c.platform})</option>
          ))}
        </select>
      </div>

      {!competitor ? (
        <div className="empty-state">
          <h3>Select a competitor</h3>
          <p>Choose one then click Generate Strategy.</p>
        </div>
      ) : loading ? (
        <div className="loading-center">
          <div className="spinner" />
          AI is analyzing @{competitor.handle}...
        </div>
      ) : strategy ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <div className="section-label">AI Strategy for</div>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>@{competitor.handle}</h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={regenerate}>Regenerate</button>
          </div>
          <div className="strategy-card">
            <div
              style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.85 }}
              dangerouslySetInnerHTML={{ __html: markdownToHtml(strategy) }}
            />
          </div>
        </>
      ) : (
        <div className="generate-btn-wrap">
          <p>Analyze @{competitor.handle}&apos;s top content and generate an AI strategy to beat them.</p>
          <button className="btn btn-primary" onClick={generate} style={{ padding: '14px 28px', fontSize: 14 }}>
            Generate Strategy
          </button>
        </div>
      )}
    </div>
  );
}
