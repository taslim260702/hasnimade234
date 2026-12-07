import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AuthForm from '@/components/AuthForm';

export default async function LoginPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect('/dashboard');

  const { count } = await supabase.from('stores').select('id', { count: 'exact', head: true });
  const allowRegister = (count || 0) === 0;

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-slate-500">Memuat...</div>}>
      <AuthForm mode="login" allowRegister={allowRegister} />
    </Suspense>
  );
}
