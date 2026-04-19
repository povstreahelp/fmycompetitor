'use client';

import { useState } from 'react';
import AddCompetitorForm from '@/components/AddCompetitorForm';

export default function OverviewAddSlot({ forceOpen = false }: { forceOpen?: boolean }) {
  const [open, setOpen] = useState(forceOpen);

  if (open) return <AddCompetitorForm onDone={forceOpen ? undefined : () => setOpen(false)} />;

  return (
    <button className="add-comp-card" onClick={() => setOpen(true)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
      </svg>
      <h3>Add Competitor</h3>
      <p>Track their posts, growth, and strategy</p>
    </button>
  );
}
