import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { formatRupiah, formatDateTimeId } from '@/lib/utils';
import { Package, TrendingUp, TrendingDown, Wallet, AlertTriangle, ExternalLink } from '@/components/icons';
import CopyStoreUrl from '@/components/CopyStoreUrl';
import type { Order, Transaction } from '@/lib/types';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: store } = await supabase.from('stores').select('*').eq('user_id', user.id).maybeSingle();
  if (!store) redirect('/dashboard/setup');

  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

  const [productsRes, lowStockRes, monthTxRes, recentOrdersRes, recentTxRes] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('store_id', store.id),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('store_id', store.id).lte('stock', 0),
    supabase.from('transactions').select('type, amount').eq('store_id', store.id).gte('transaction_date', monthStart),
    supabase.from('orders').select('*').eq('store_id', store.id).order('created_at', { ascending: false }).limit(5),
    supabase.from('transactions').select('*').eq('store_id', store.id).order('transaction_date', { ascending: false }).order('created_at', { ascending: false }).limit(5),
  ]);

  const monthTx = (monthTxRes.data || []) as Pick<Transaction, 'type' | 'amount'>[];
  const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const net = income - expense;
  const totalProducts = productsRes.count || 0;
  const lowStock = lowStockRes.count || 0;
  const recentOrders = (recentOrdersRes.data || []) as Order[];
  const recentTx = (recentTxRes.data || []) as Transaction[];

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const storePath = '/';

  const statusLabel: Record<string, string> = { pending: 'Menunggu Konfirmasi', completed: 'Selesai', cancelled: 'Dibatalkan' };
  const statusClass: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700',
    completed: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-rose-50 text-rose-700',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Ringkasan Toko</h1>
        <p className="mt-1 text-sm text-slate-600">Selamat datang kembali, berikut gambaran toko <span className="font-medium text-slate-800">{store.store_name}</span>.</p>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700">Tautan Toko Anda</p>
            <p className="mt-1 text-sm text-slate-500">Bagikan tautan ini kepada pelanggan agar mereka bisa melihat produk Anda.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyStoreUrl />
            <a href={storePath} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <ExternalLink size={16} /> Buka Toko
            </a>
          </div>
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <span className="text-slate-500">{baseUrl || 'https://domain-anda.com'}</span>{storePath}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Pemasukan Bulan Ini</span><div className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><TrendingUp size={18} /></div></div>
          <p className="mt-3 text-xl font-bold text-slate-900">{formatRupiah(income)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Pengeluaran Bulan Ini</span><div className="rounded-lg bg-rose-50 p-2 text-rose-600"><TrendingDown size={18} /></div></div>
          <p className="mt-3 text-xl font-bold text-slate-900">{formatRupiah(expense)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Laba Bersih</span><div className="rounded-lg bg-sky-50 p-2 text-sky-600"><Wallet size={18} /></div></div>
          <p className={`mt-3 text-xl font-bold ${net >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>{formatRupiah(net)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Total Produk</span><div className="rounded-lg bg-violet-50 p-2 text-violet-600"><Package size={18} /></div></div>
          <p className="mt-3 text-xl font-bold text-slate-900">{totalProducts}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Stok Habis</span><div className="rounded-lg bg-amber-50 p-2 text-amber-600"><AlertTriangle size={18} /></div></div>
          <p className="mt-3 text-xl font-bold text-slate-900">{lowStock}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-slate-900">Pesanan Terbaru</h2>
            <Link href="/dashboard/orders" className="text-sm font-medium text-emerald-700 hover:underline">Lihat semua</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentOrders.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">Belum ada pesanan masuk.</p>}
            {recentOrders.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{o.buyer_name}</p>
                  <p className="text-xs text-slate-500">{formatDateTimeId(o.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-800">{formatRupiah(Number(o.total_amount))}</p>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass[o.status]}`}>{statusLabel[o.status]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-slate-900">Transaksi Terbaru</h2>
            <Link href="/dashboard/finance" className="text-sm font-medium text-emerald-700 hover:underline">Lihat semua</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTx.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">Belum ada transaksi tercatat.</p>}
            {recentTx.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{t.category}</p>
                  <p className="truncate text-xs text-slate-500">{t.description || formatDateTimeId(t.created_at)}</p>
                </div>
                <p className={`text-sm font-semibold ${t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatRupiah(Number(t.amount))}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
