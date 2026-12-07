'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Order, OrderStatus } from '@/lib/types';
import { formatRupiah, formatDateTimeId } from '@/lib/utils';
import { confirmOrderPaid, cancelOrder } from './actions';
import { CheckCircle2, XCircle, Clock, Package, Loader2 } from '@/components/icons';

const tabs: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Menunggu Konfirmasi' },
  { key: 'completed', label: 'Selesai' },
  { key: 'cancelled', label: 'Dibatalkan' },
];

const statusLabel: Record<OrderStatus, string> = {
  pending: 'Menunggu Konfirmasi',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};
const statusClass: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function OrdersManager({ storeId, initialOrders }: { storeId: string; initialOrders: Order[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [tab, setTab] = useState<'all' | OrderStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => (tab === 'all' ? orders : orders.filter((o) => o.status === tab)), [orders, tab]);

  const handleConfirm = async (id: string) => {
    setBusyId(id);
    setNotice(null);
    const res = await confirmOrderPaid(id);
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'completed' } : o)));
      setNotice({ type: 'ok', text: res.message });
      startTransition(() => router.refresh());
    } else {
      setNotice({ type: 'err', text: res.message });
    }
    setBusyId(null);
  };

  const handleCancel = async (id: string) => {
    const ok = window.confirm('Yakin ingin membatalkan pesanan ini?');
    if (!ok) return;
    setBusyId(id);
    setNotice(null);
    const res = await cancelOrder(id);
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o)));
      setNotice({ type: 'ok', text: res.message });
      startTransition(() => router.refresh());
    } else {
      setNotice({ type: 'err', text: res.message });
    }
    setBusyId(null);
  };

  const count = (k: 'all' | OrderStatus) => (k === 'all' ? orders.length : orders.filter((o) => o.status === k).length);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${tab === t.key ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {t.label} <span className={`ml-1 text-xs ${tab === t.key ? 'text-emerald-100' : 'text-slate-400'}`}>({count(t.key)})</span>
          </button>
        ))}
      </div>

      {notice && (
        <div className={`rounded-lg px-4 py-3 text-sm ${notice.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notice.text}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Package className="mx-auto text-slate-300" size={40} />
          <p className="mt-3 font-medium text-slate-700">Tidak ada pesanan</p>
          <p className="mt-1 text-sm text-slate-500">Pesanan dari pelanggan akan muncul di sini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{o.buyer_name}</h3>
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusClass[o.status]}`}>
                      {o.status === 'pending' && <Clock size={12} />}
                      {o.status === 'completed' && <CheckCircle2 size={12} />}
                      {o.status === 'cancelled' && <XCircle size={12} />}
                      {statusLabel[o.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{o.buyer_phone}</p>
                  <p className="mt-1 text-sm text-slate-600">{o.buyer_address}</p>
                  {o.notes && <p className="mt-1 text-sm text-slate-500">Catatan: {o.notes}</p>}
                  <p className="mt-2 text-xs text-slate-400">{formatDateTimeId(o.created_at)}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">Total Pesanan</p>
                  <p className="text-lg font-bold text-slate-900">{formatRupiah(Number(o.total_amount))}</p>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-100">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">Produk</th>
                      <th className="px-3 py-2 font-medium">Harga</th>
                      <th className="px-3 py-2 font-medium">Qty</th>
                      <th className="px-3 py-2 font-medium text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(o.items_json || []).map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 text-slate-800">{item.name}</td>
                        <td className="px-3 py-2 text-slate-600">{formatRupiah(Number(item.price))}</td>
                        <td className="px-3 py-2 text-slate-600">{item.qty}</td>
                        <td className="px-3 py-2 text-right font-medium text-slate-800">{formatRupiah(Number(item.price) * Number(item.qty))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {o.status === 'pending' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => handleConfirm(o.id)}
                    disabled={busyId === o.id}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
                  >
                    {busyId === o.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    Konfirmasi Lunas
                  </button>
                  <button
                    onClick={() => handleCancel(o.id)}
                    disabled={busyId === o.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-70"
                  >
                    <XCircle size={16} /> Batalkan
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {isPending && <p className="text-xs text-slate-400">Memperbarui data...</p>}
    </div>
  );
}

