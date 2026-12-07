import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import OrdersManager from './OrdersManager';
import type { Order } from '@/lib/types';

export default async function OrdersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).maybeSingle();
  if (!store) redirect('/dashboard/setup');

  const { data: orders } = await supabase
    .from('orders')
    .select('*')
    .eq('store_id', store.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pesanan</h1>
        <p className="mt-1 text-sm text-slate-600">Pantau pesanan masuk dan konfirmasi pembayaran pelanggan.</p>
      </div>
      <OrdersManager storeId={store.id} initialOrders={(orders || []) as Order[]} />
    </div>
  );
}

