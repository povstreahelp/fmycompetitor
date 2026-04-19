import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProfile } from '@/lib/db';
import Sidebar from '@/components/Sidebar';
import { ToastProvider } from '@/components/Toast';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const profile = await getProfile(supabase, user.id);

  return (
    <ToastProvider>
      <div className="app-shell">
        <Sidebar email={user.email ?? null} tier={profile?.tier ?? 'free'} />
        <main className="main">{children}</main>
      </div>
    </ToastProvider>
  );
}
