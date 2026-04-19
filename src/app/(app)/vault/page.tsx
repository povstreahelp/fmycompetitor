import { createClient } from '@/lib/supabase/server';
import { getVaultItems, getProfile } from '@/lib/db';
import { TIER_LIMITS } from '@/lib/supabase/types';
import VaultGrid from './VaultGrid';

export default async function VaultPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [items, profile] = await Promise.all([
    getVaultItems(supabase),
    user ? getProfile(supabase, user.id) : Promise.resolve(null),
  ]);
  const tier = profile?.tier ?? 'free';
  const canAccess = TIER_LIMITS[tier].vault;

  return (
    <>
      <div className="view-header">
        <div>
          <h1>Vault</h1>
          <p>Your saved posts for inspiration</p>
        </div>
      </div>
      <div className="view-body">
        {!canAccess ? (
          <div className="upgrade-prompt" style={{ maxWidth: 440, margin: '40px auto' }}>
            <h3>Content Vault</h3>
            <p>Save top-performing posts for inspiration. Available from the Lurker plan.</p>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>Vault is empty</h3>
            <p>Go to Spy Mode and save posts you want to reference later.</p>
          </div>
        ) : (
          <VaultGrid items={items} />
        )}
      </div>
    </>
  );
}
