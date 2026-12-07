import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import SetupForm from './SetupForm';

export default async function SetupPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: ownStore } = await supabase.from('stores').select('id').eq('user_id', user.id).maybeSingle();
  if (ownStore) redirect('/dashboard');

  const { count } = await supabase.from('stores').select('id', { count: 'exact', head: true });
  if ((count || 0) > 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <h1 className="text-xl font-bold">Toko sudah tersedia</h1>
          <p className="mt-2 text-sm">Toko ini sudah dibuat oleh admin. Silakan masuk menggunakan akun admin yang benar.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Siapkan Toko Anda</h1>
        <p className="mt-1 text-sm text-slate-600">Lengkapi informasi dasar toko. Anda bisa mengubahnya nanti di menu Pengaturan Toko.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <SetupForm userId={user.id} defaultEmail={user.email || ''} />
      </div>
    </div>
  );
}
