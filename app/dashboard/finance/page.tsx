import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import FinanceManager from './FinanceManager';
import type { Transaction } from '@/lib/types';

export default async function FinancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).maybeSingle();
  if (!store) redirect('/dashboard/setup');

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .eq('store_id', store.id)
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Keuangan</h1>
        <p className="mt-1 text-sm text-slate-600">Catat pemasukan dan pengeluaran agar arus kas toko tetap sehat.</p>
      </div>
      <FinanceManager storeId={store.id} initialTransactions={(transactions || []) as Transaction[]} />
    </div>
  );
}

