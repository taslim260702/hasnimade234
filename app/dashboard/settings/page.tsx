import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import SettingsForm from './SettingsForm';
import type { Store } from '@/lib/types';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: store } = await supabase.from('stores').select('*').eq('user_id', user.id).maybeSingle();
  if (!store) redirect('/dashboard/setup');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengaturan Toko</h1>
        <p className="mt-1 text-sm text-slate-600">Perbarui informasi toko, tampilan, dan identitas brand Anda.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <SettingsForm store={store as Store} />
      </div>
    </div>
  );
}

