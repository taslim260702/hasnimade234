'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Transaction, TransactionType } from '@/lib/types';
import { formatRupiah, formatDateId, toDateInputValue } from '@/lib/utils';
import { Plus, TrendingUp, TrendingDown, Wallet, Trash2, Loader2, X, Calendar } from '@/components/icons';

type Period = 'today' | 'week' | 'month' | 'all';

const periodLabels: Record<Period, string> = {
  today: 'Hari Ini',
  week: 'Minggu Ini',
  month: 'Bulan Ini',
  all: 'Semua Waktu',
};

const expenseCategories = ['Penjualan Offline', 'Restock Barang', 'Bahan Baku', 'Packing & Pengiriman', 'Operasional', 'Lainnya'];
const incomeCategories = ['Penjualan Offline', 'Penjualan Online', 'Lainnya'];

function inPeriod(dateStr: string, period: Period): boolean {
  if (period === 'all') return true;
  const d = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'today') return d.getTime() === today.getTime();
  if (period === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  if (period === 'week') {
    const day = today.getDay(); // 0 Sun
    const diffToMonday = (day === 0 ? 6 : day - 1);
    const monday = new Date(today);
    monday.setDate(today.getDate() - diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return d >= monday && d <= sunday;
  }
  return true;
}

export default function FinanceManager({ storeId, initialTransactions }: { storeId: string; initialTransactions: Transaction[] }) {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [period, setPeriod] = useState<Period>('month');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [type, setType] = useState<TransactionType>('income');
  const [category, setCategory] = useState('Penjualan Offline');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [description, setDescription] = useState('');

  const filteredByPeriod = useMemo(() => transactions.filter((t) => inPeriod(t.transaction_date, period)), [transactions, period]);
  const income = filteredByPeriod.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = filteredByPeriod.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const net = income - expense;

  const tableRows = useMemo(() => {
    return filteredByPeriod.filter((t) => (filterType === 'all' ? true : t.type === filterType));
  }, [filteredByPeriod, filterType]);

  const openModal = () => {
    setType('income');
    setCategory('Penjualan Offline');
    setAmount('');
    setDate(toDateInputValue(new Date()));
    setDescription('');
    setError(null);
    setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const amt = Number(amount);
    if (!amt || amt <= 0) { setError('Nominal harus lebih dari 0.'); setSaving(false); return; }
    const payload = {
      store_id: storeId,
      order_id: null,
      type,
      category,
      description: description.trim() || null,
      amount: amt,
      transaction_date: date,
    };
    const { data, error } = await supabase.from('transactions').insert(payload).select('*').single();
    if (error) {
      setError('Gagal menyimpan transaksi. Silakan coba lagi.');
      setSaving(false);
      return;
    }
    setTransactions((prev) => [data as Transaction, ...prev].sort((a, b) => (b.transaction_date + b.created_at).localeCompare(a.transaction_date + a.created_at)));
    setSaving(false);
    setModalOpen(false);
  };

  const remove = async (id: string) => {
    const ok = window.confirm('Hapus transaksi ini? Tindakan ini tidak dapat dibatalkan.');
    if (!ok) return;
    setDeletingId(id);
    const { error } = await supabase.from('transactions').delete().eq('id', id).eq('store_id', storeId);
    if (!error) setTransactions((prev) => prev.filter((t) => t.id !== id));
    setDeletingId(null);
  };

  const categories = type === 'income' ? incomeCategories : expenseCategories;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(periodLabels) as Period[]).map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className={`rounded-full border px-4 py-2 text-sm font-medium ${period === p ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
              {periodLabels[p]}
            </button>
          ))}
        </div>
        <button onClick={openModal} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
          <Plus size={16} /> Catat Transaksi Manual
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Total Pemasukan</span><div className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><TrendingUp size={18} /></div></div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{formatRupiah(income)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Total Pengeluaran</span><div className="rounded-lg bg-rose-50 p-2 text-rose-600"><TrendingDown size={18} /></div></div>
          <p className="mt-3 text-2xl font-bold text-rose-600">{formatRupiah(expense)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Laba Bersih</span><div className="rounded-lg bg-sky-50 p-2 text-sky-600"><Wallet size={18} /></div></div>
          <p className={`mt-3 text-2xl font-bold ${net >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>{formatRupiah(net)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold text-slate-900">Buku Transaksi</h2>
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-slate-400" />
            <select value={filterType} onChange={(e) => setFilterType(e.target.value as 'all' | TransactionType)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
              <option value="all">Semua</option>
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3 font-medium">Tipe</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 font-medium">Keterangan</th>
                <th className="px-4 py-3 font-medium text-right">Nominal</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableRows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Belum ada transaksi pada periode ini.</td></tr>
              )}
              {tableRows.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{formatDateId(t.transaction_date)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{t.category}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-[260px] truncate">{t.description || '-'}</td>
                  <td className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatRupiah(Number(t.amount))}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => remove(t.id)} disabled={deletingId === t.id} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50" title="Hapus transaksi">
                      {deletingId === t.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Catat Transaksi Manual</h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={save} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tipe Transaksi</label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setType('income'); setCategory('Penjualan Offline'); }} className={`rounded-lg border px-3 py-2.5 text-sm font-medium ${type === 'income' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Pemasukan</button>
                  <button type="button" onClick={() => { setType('expense'); setCategory('Restock Barang'); }} className={`rounded-lg border px-3 py-2.5 text-sm font-medium ${type === 'expense' ? 'border-rose-600 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Pengeluaran</button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Kategori</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Nominal (Rp)</label>
                <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Contoh: 50000" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tanggal</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Keterangan (opsional)</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Contoh: Beli bahan kemasan" />
              </div>
              {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Batal</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70">
                  {saving && <Loader2 size={16} className="animate-spin" />} Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

