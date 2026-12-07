'use server';

import { createClient } from '@/lib/supabase/server';
import type { OrderItem } from '@/lib/types';

export async function confirmOrderPaid(orderId: string): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sesi Anda berakhir. Silakan masuk kembali.' };

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).maybeSingle();
  if (!store) return { ok: false, message: 'Toko tidak ditemukan.' };

  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .eq('store_id', store.id)
    .single();

  if (orderErr || !order) return { ok: false, message: 'Pesanan tidak ditemukan.' };
  if (order.status === 'completed') return { ok: false, message: 'Pesanan ini sudah dikonfirmasi sebelumnya.' };
  if (order.status === 'cancelled') return { ok: false, message: 'Pesanan yang dibatalkan tidak bisa dikonfirmasi.' };

  const items = (order.items_json || []) as OrderItem[];
  // Deduct stock per item
  for (const item of items) {
    if (!item.product_id || !item.qty) continue;
    const { data: product } = await supabase
      .from('products')
      .select('id, stock')
      .eq('id', item.product_id)
      .eq('store_id', store.id)
      .maybeSingle();
    if (product) {
      const newStock = Math.max(0, Number(product.stock) - Number(item.qty));
      await supabase.from('products').update({ stock: newStock }).eq('id', product.id).eq('store_id', store.id);
    }
  }

  const { error: updErr } = await supabase
    .from('orders')
    .update({ status: 'completed' })
    .eq('id', orderId)
    .eq('store_id', store.id)
    .eq('status', 'pending');

  if (updErr) return { ok: false, message: 'Gagal memperbarui status pesanan.' };

  // Insert income transaction (avoid duplicate by checking order_id)
  const { data: existingTx } = await supabase
    .from('transactions')
    .select('id')
    .eq('order_id', orderId)
    .eq('store_id', store.id)
    .maybeSingle();

  if (!existingTx) {
    await supabase.from('transactions').insert({
      store_id: store.id,
      order_id: orderId,
      type: 'income',
      category: 'Penjualan Online',
      description: `Pembayaran pesanan dari ${order.buyer_name}`,
      amount: Number(order.total_amount),
      transaction_date: new Date().toISOString().slice(0, 10),
    });
  }

  return { ok: true, message: 'Pesanan berhasil dikonfirmasi sebagai lunas.' };
}

export async function cancelOrder(orderId: string): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sesi Anda berakhir. Silakan masuk kembali.' };

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).maybeSingle();
  if (!store) return { ok: false, message: 'Toko tidak ditemukan.' };

  const { data: order } = await supabase.from('orders').select('status').eq('id', orderId).eq('store_id', store.id).single();
  if (!order) return { ok: false, message: 'Pesanan tidak ditemukan.' };
  if (order.status === 'completed') return { ok: false, message: 'Pesanan yang sudah selesai tidak bisa dibatalkan.' };

  const { error } = await supabase.from('orders').update({ status: 'cancelled' }).eq('id', orderId).eq('store_id', store.id);
  if (error) return { ok: false, message: 'Gagal membatalkan pesanan.' };
  return { ok: true, message: 'Pesanan berhasil dibatalkan.' };
}

