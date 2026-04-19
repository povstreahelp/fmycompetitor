import { createClient } from '@/lib/supabase/server';
import { getCompetitors, getLatestBrief, getProfile } from '@/lib/db';
import { TIER_LIMITS } from '@/lib/supabase/types';
import AttackPane from './AttackPane';

export default async function AttackPage({
  searchParams,
}: { searchParams: Promise<{ c?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [competitors, profile] = await Promise.all([
    getCompetitors(supabase),
    user ? getProfile(supabase, user.id) : Promise.resolve(null),
  ]);
  const tier = profile?.tier ?? 'free';

  const selectedId = sp.c && competitors.find(c => c.id === sp.c) ? sp.c : '';
  const initialBrief = selectedId
    ? await getLatestBrief(supabase, 'strategy', selectedId)
    : null;

  return (
    <>
      <div className="view-header">
        <div>
          <h1>Attack Mode</h1>
          <p>AI-powered strategy based on competitor data</p>
        </div>
      </div>
      <div className="view-body">
        {!TIER_LIMITS[tier].ai ? (
          <div className="attack-container">
            <div className="upgrade-prompt">
              <h3>AI Strategy Generation</h3>
              <p>Unlock AI-powered content strategies. Available from the Strategist plan.</p>
            </div>
          </div>
        ) : (
          <AttackPane
            competitors={competitors}
            selectedId={selectedId}
            initialStrategy={initialBrief?.content || null}
          />
        )}
      </div>
    </>
  );
}
