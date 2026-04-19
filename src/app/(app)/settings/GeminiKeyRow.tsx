'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/Toast';

export default function GeminiKeyRow({ hasKey }: { hasKey: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!value.trim()) return;
    setSaving(true);
    const res = await fetch('/api/settings/gemini-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: value.trim() }),
    });
    setSaving(false);
    if (res.ok) {
      setValue('');
      toast('Gemini API key saved');
      router.refresh();
    } else {
      toast('Save failed', 'error');
    }
  }

  return (
    <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
      <div>
        <div className="settings-row-label">Gemini API Key</div>
        <div className="settings-row-sub">
          Used for Attack Mode. Get a free key at{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
            aistudio.google.com
          </a>. Falls back to the server-configured key if unset.
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, width: '100%' }}>
        <input
          type="password"
          className="form-input"
          style={{ flex: 1, fontFamily: 'monospace', fontSize: 12, marginBottom: 0 }}
          placeholder={hasKey ? '•••••••••••••• (saved — paste a new key to replace)' : 'AIza...'}
          value={value}
          onChange={e => setValue(e.target.value)}
        />
        <button className="btn btn-primary btn-sm" onClick={save} disabled={saving || !value.trim()}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
      {hasKey && <div style={{ fontSize: 11, color: 'var(--accent4)' }}>✓ Key saved</div>}
    </div>
  );
}
