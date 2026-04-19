import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getCompetitors, getProfile } from '@/lib/db';
import { TIER_LIMITS } from '@/lib/supabase/types';
import CompetitorCard from '@/components/CompetitorCard';
import OverviewAddSlot from './OverviewAddSlot';

export default async function OverviewPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [competitors, profile] = await Promise.all([
    getCompetitors(supabase),
    user ? getProfile(supabase, user.id) : Promise.resolve(null),
  ]);

  const tier = profile?.tier ?? 'free';
  const limits = TIER_LIMITS[tier];
  const canAdd = competitors.length < limits.competitors;

  return (
    <>
      <div className="view-header">
        <div>
          <h1>Overview</h1>
          <p>Your tracked competitors</p>
        </div>
        <div className="view-header-actions">
          <Link href="#add" className="btn btn-primary btn-sm">+ Add Competitor</Link>
        </div>
      </div>
      <div className="view-body">
        {competitors.length === 0 ? (
          <div style={{ maxWidth: 420, margin: '40px auto' }}>
            <OverviewAddSlot forceOpen />
          </div>
        ) : (
          <>
            <div className="competitors-grid">
              {competitors.map(c => <CompetitorCard key={c.id} c={c} />)}
              {canAdd
                ? <OverviewAddSlot />
                : (
                  <div className="upgrade-prompt" style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 200, justifyContent: 'center' }}>
                    <h3>Track more competitors</h3>
                    <p>You&apos;re at the {limits.competitors}-competitor limit for the {limits.label} plan.</p>
                  </div>
                )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
