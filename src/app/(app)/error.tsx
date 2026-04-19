'use client';

import { useEffect } from 'react';

export default function AppError({
  error, reset,
}: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('[app error]', error); }, [error]);

  return (
    <div style={{ padding: 40, color: 'var(--text)' }}>
      <h1 style={{ fontSize: 20, fontWeight: 800, marginBottom: 12 }}>Something went wrong</h1>
      <pre style={{
        background: 'rgba(248,113,113,0.08)',
        border: '1px solid rgba(248,113,113,0.25)',
        color: '#F87171',
        padding: 14,
        borderRadius: 8,
        fontSize: 12,
        fontFamily: 'monospace',
        whiteSpace: 'pre-wrap',
        maxWidth: 800,
      }}>{error.message}{error.digest ? `\n\ndigest: ${error.digest}` : ''}</pre>
      <button onClick={reset} className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
        Try again
      </button>
    </div>
  );
}
