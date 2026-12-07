import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DashboardShell from '@/components/DashboardShell';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: store } = await supabase
    .from('stores')
    .select('store_name, slug')
    .eq('user_id', user.id)
    .maybeSingle();

  return (
    <DashboardShell storeName={store?.store_name || ''} storeSlug={store?.slug || ''}>
      {children}
    </DashboardShell>
  );
}

