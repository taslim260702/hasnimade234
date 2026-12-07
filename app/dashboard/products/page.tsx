import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProductsManager from './ProductsManager';
import type { Category, Product } from '@/lib/types';

export default async function ProductsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: store } = await supabase.from('stores').select('id, user_id').eq('user_id', user.id).maybeSingle();
  if (!store) redirect('/dashboard/setup');

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from('products').select('*, categories(name)').eq('store_id', store.id).order('created_at', { ascending: false }),
    supabase.from('categories').select('*').eq('store_id', store.id).order('name'),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Produk & Stok</h1>
        <p className="mt-1 text-sm text-slate-600">Kelola katalog produk, harga, dan ketersediaan stok toko Anda.</p>
      </div>
      <ProductsManager
        storeId={store.id}
        userId={store.user_id}
        initialProducts={(products || []) as Product[]}
        initialCategories={(categories || []) as Category[]}
      />
    </div>
  );
}

