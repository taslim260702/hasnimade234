'use server';

import { createClient } from '@/lib/supabase/server';
import type { OrderItem } from '@/lib/types';

type PlaceOrderInput = {
  storeId: string;
  buyerName: string;
  buyerPhone: string;
  buyerAddress: string;
  notes?: string;
  items: OrderItem[];
  totalAmount: number;
};

export async function placeOrder(input: PlaceOrderInput): Promise<{ ok: boolean; message: string; orderId?: string }> {
  const supabase = await createClient();

  if (!input.storeId || !input.buyerName || !input.buyerPhone || !input.buyerAddress) {
    return { ok: false, message: 'Mohon lengkapi semua data pemesan.' };
  }
  if (!input.items || input.items.length === 0) {
    return { ok: false, message: 'Keranjang belanja masih kosong.' };
  }

  // Validate store exists and active
  const { data: store } = await supabase
    .from('stores')
    .select('id, is_active')
    .eq('id', input.storeId)
    .eq('is_active', true)
    .maybeSingle();
  if (!store) return { ok: false, message: 'Toko tidak ditemukan atau sedang tidak aktif.' };

  // Recalculate total on server for basic integrity
  const sanitizedItems: OrderItem[] = input.items.map((i) => ({
    product_id: i.product_id,
    name: i.name,
    price: Number(i.price),
    qty: Math.max(1, Number(i.qty)),
    image_url: i.image_url || null,
  }));
  const total = sanitizedItems.reduce((s, i) => s + i.price * i.qty, 0);

  const orderId = crypto.randomUUID();
  const { error } = await supabase.from('orders').insert({
    id: orderId,
    store_id: input.storeId,
    buyer_name: input.buyerName.trim(),
    buyer_phone: input.buyerPhone.trim(),
    buyer_address: input.buyerAddress.trim(),
    notes: input.notes?.trim() || null,
    items_json: sanitizedItems,
    total_amount: total,
    status: 'pending',
  });

  if (error) {
    return { ok: false, message: 'Maaf, pesanan gagal dibuat. Silakan coba lagi.' };
  }

  return { ok: true, message: 'Pesanan berhasil dibuat.', orderId };
}
