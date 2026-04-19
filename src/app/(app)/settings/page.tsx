import { createClient } from '@/lib/supabase/server';
import { getCompetitors, getProfile } from '@/lib/db';
import { TIER_LIMITS } from '@/lib/supabase/types';
import { timeAgo } from '@/lib/format';
import GeminiKeyRow from './GeminiKeyRow';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [competitors, profile] = await Promise.all([
    getCompetitors(supabase),
    user ? getProfile(supabase, user.id) : Promise.resolve(null),
  ]);
  const tier = profile?.tier ?? 'free';
  const limits = TIER_LIMITS[tier];
  const hasKey = Boolean(profile?.gemini_api_key);

  return (
    <>
      <div className="view-header">
        <div>
          <h1>Settings</h1>
          <p>Account and plan management</p>
        </div>
      </div>
      <div className="view-body">
        <div className="settings-section">
          <h2>Account</h2>
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Email</div>
              <div className="settings-row-sub">{user?.email ?? '—'}</div>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h2>Your Plan</h2>
          <div className="tier-card">
            <div className="tier-name">{limits.label} Plan</div>
            <div className="tier-features">
              <div className={`tier-feature ${limits.competitors >= 1 ? 'on' : 'off'}`}>
                {limits.competitors} competitor{limits.competitors > 1 ? 's' : ''}
              </div>
              <div className={`tier-feature ${limits.ai ? 'on' : 'off'}`}>AI strategy generation</div>
              <div className={`tier-feature ${limits.vault ? 'on' : 'off'}`}>Content vault</div>
              <div className={`tier-feature ${limits.alerts ? 'on' : 'off'}`}>Viral alerts</div>
              <div className={`tier-feature ${limits.refreshInterval !== 'manual' ? 'on' : 'off'}`}>
                Auto-refresh ({limits.refreshInterval})
              </div>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h2>Competitors ({competitors.length}/{limits.competitors})</h2>
          {competitors.map(c => (
            <div key={c.id} className="settings-row">
              <div>
                <div className="settings-row-label">@{c.handle}</div>
                <div className="settings-row-sub">
                  {c.platform} · {c.last_scraped_at ? `Last scraped ${timeAgo(c.last_scraped_at)}` : 'Not yet scraped'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="settings-section">
          <h2>AI Settings</h2>
          <GeminiKeyRow hasKey={hasKey} />
        </div>
      </div>
    </>
  );
}
