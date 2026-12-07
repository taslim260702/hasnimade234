import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import Storefront from '@/components/Storefront';
import type { Store, Category, Product } from '@/lib/types';
import { Store as StoreIcon } from '@/components/icons';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const supabase = await createClient();
  const { data: store } = await supabase
    .from('stores')
    .select('store_name, description')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!store) {
    return {
      title: 'Toko Online',
      description: 'Website toko online sederhana untuk menampilkan produk dan menerima pesanan.',
    };
  }
  return {
    title: `${store.store_name} | Toko Online`,
    description: store.description || `Belanja produk terbaik dari ${store.store_name}.`,
  };
}

export default async function Home() {
  const supabase = await createClient();
  const { data: store } = await supabase
    .from('stores')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!store) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
          <div className="flex items-center gap-2 font-bold text-emerald-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <StoreIcon size={20} />
            </div>
            <span className="text-lg">Toko Online</span>
          </div>
          <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white">Masuk Admin</Link>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <StoreIcon size={28} />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-slate-900">Toko belum disiapkan</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">Silakan masuk sebagai admin untuk membuat dan mengatur toko Anda.</p>
            <Link href="/login" className="mt-6 inline-flex rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700">Masuk sebagai Admin</Link>
          </div>
        </main>
      </div>
    );
  }

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('*').eq('store_id', store.id).order('name'),
    supabase.from('products').select('*, categories(name)').eq('store_id', store.id).eq('is_available', true).order('created_at', { ascending: false }),
  ]);

  return (
    <div>
      <div className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ backgroundColor: store.theme_color || '#0F172A' }}>
              <StoreIcon size={16} />
            </div>
            <span className="truncate">{store.store_name}</span>
          </div>
          <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">Masuk Admin</Link>
        </div>
      </div>
      <Storefront
        store={store as Store}
        categories={(categories || []) as Category[]}
        products={(products || []) as Product[]}
      />
    </div>
  );
}
