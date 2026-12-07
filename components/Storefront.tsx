'use client';

import { useMemo, useState } from 'react';
import { ShoppingCart, Search, Plus, Minus, X, Store, MapPin, Phone, User, MessageCircle, Trash2, Package } from '@/components/icons';
import type { Store as StoreType, Category, Product } from '@/lib/types';
import { formatRupiah, normalizeWhatsapp } from '@/lib/utils';
import { useCartStore, getCartItems, getCartTotal, getCartCount } from '@/lib/store/cart';
import { placeOrder } from '@/app/actions/storefront';

export default function Storefront({
  store, categories, products,
}: { store: StoreType; categories: Category[]; products: Product[] }) {
  const theme = store.theme_color || '#0F172A';
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string>('all');
  const [cartOpen, setCartOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waLink, setWaLink] = useState<string | null>(null);

  const items = useCartStore((s) => getCartItems(s, store.slug));
  const addItem = useCartStore((s) => s.addItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearStore = useCartStore((s) => s.clearStore);

  const total = getCartTotal(items);
  const count = getCartCount(items);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = activeCat === 'all' ? true : p.category_id === activeCat;
      return matchSearch && matchCat;
    });
  }, [products, search, activeCat]);

  const handleAdd = (p: Product) => {
    const price = p.discount_price != null && p.discount_price < p.price ? Number(p.discount_price) : Number(p.price);
    addItem(store.slug, {
      product_id: p.id,
      name: p.name,
      price,
      image_url: p.image_url,
      stock: p.stock,
    }, 1);
    setCartOpen(true);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) { setError('Keranjang belanja masih kosong.'); return; }
    if (!buyerName.trim() || !buyerPhone.trim() || !buyerAddress.trim()) {
      setError('Mohon lengkapi nama, nomor WhatsApp, dan alamat pengiriman.');
      return;
    }
    setSubmitting(true);
    const payloadItems = items.map((i) => ({
      product_id: i.product_id,
      name: i.name,
      price: i.price,
      qty: i.qty,
      image_url: i.image_url,
    }));
    const res = await placeOrder({
      storeId: store.id,
      buyerName: buyerName.trim(),
      buyerPhone: buyerPhone.trim(),
      buyerAddress: buyerAddress.trim(),
      notes: notes.trim() || undefined,
      items: payloadItems,
      totalAmount: total,
    });
    if (!res.ok) {
      setError(res.message);
      setSubmitting(false);
      return;
    }

    const lines: string[] = [];
    lines.push(`Halo ${store.store_name}, saya ingin memesan:`);
    lines.push('');
    items.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} x${item.qty} - ${formatRupiah(item.price * item.qty)}`);
    });
    lines.push('');
    lines.push(`Total: *${formatRupiah(total)}*`);
    lines.push('');
    lines.push('Data Pemesan:');
    lines.push(`Nama: ${buyerName.trim()}`);
    lines.push(`No. WhatsApp: ${buyerPhone.trim()}`);
    lines.push(`Alamat/Catatan: ${buyerAddress.trim()}`);
    if (notes.trim()) lines.push(`Catatan tambahan: ${notes.trim()}`);
    lines.push('');
    lines.push('Terima kasih.');

    const waNumber = normalizeWhatsapp(store.whatsapp_number);
    const text = encodeURIComponent(lines.join('\n'));
    const whatsappUrl = `https://wa.me/${waNumber}?text=${text}`;

    clearStore(store.slug);
    setSubmitting(false);
    setCartOpen(false);
    setWaLink(whatsappUrl);
    // eslint-disable-next-line react-hooks/immutability
    window.location.href = whatsappUrl;
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Banner */}
      <div className="relative h-40 w-full sm:h-56" style={{ backgroundColor: theme }}>
        {store.banner_url && (
          <img src={store.banner_url} alt={`Banner ${store.store_name}`} className="absolute inset-0 h-full w-full object-cover opacity-90" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        {/* Header */}
        <div className="-mt-10 relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow" style={{ outline: `2px solid ${theme}20` }}>
              {store.logo_url ? (
                <img src={store.logo_url} alt={store.store_name} className="h-full w-full object-cover" />
              ) : (
                <Store size={32} style={{ color: theme }} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{store.store_name}</h1>
                <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold text-white" style={{ backgroundColor: theme }}>
                  Buka
                </span>
              </div>
              {store.description && <p className="mt-2 text-sm leading-6 text-slate-600">{store.description}</p>}
            </div>
          </div>
        </div>

        {/* Search & filters */}
        <div className="mt-6 space-y-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button onClick={() => setActiveCat('all')} className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium border" style={activeCat === 'all' ? { backgroundColor: theme, color: '#fff', borderColor: theme } : { backgroundColor: '#fff', color: '#475569', borderColor: '#e2e8f0' }}>
              Semua
            </button>
            {categories.map((c) => (
              <button key={c.id} onClick={() => setActiveCat(c.id)} className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium border" style={activeCat === c.id ? { backgroundColor: theme, color: '#fff', borderColor: theme } : { backgroundColor: '#fff', color: '#475569', borderColor: '#e2e8f0' }}>
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Products */}
        <div className="mt-6">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Package className="mx-auto text-slate-300" size={40} />
              <p className="mt-3 font-medium text-slate-700">Produk tidak ditemukan</p>
              <p className="mt-1 text-sm text-slate-500">Coba kata kunci lain atau pilih kategori berbeda.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {filtered.map((p) => {
                const out = p.stock <= 0;
                const hasDiscount = p.discount_price != null && Number(p.discount_price) < Number(p.price);
                const displayPrice = hasDiscount ? Number(p.discount_price) : Number(p.price);
                return (
                  <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="relative aspect-square bg-slate-100">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-300"><Package size={36} /></div>
                      )}
                      {out && <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white">Habis</span>}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">{p.name}</h3>
                      <div className="mt-2">
                        <p className="text-sm font-bold" style={{ color: theme }}>{formatRupiah(displayPrice)}</p>
                        {hasDiscount && <p className="text-xs text-slate-400 line-through">{formatRupiah(Number(p.price))}</p>}
                      </div>
                      <p className={`mt-1 text-xs ${out ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>{out ? 'Stok habis' : `Sisa ${p.stock}`}</p>
                      <button
                        onClick={() => handleAdd(p)}
                        disabled={out}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                        style={!out ? { backgroundColor: theme } : {}}
                      >
                        <Plus size={15} /> Tambah
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating cart button */}
      <button
        onClick={() => setCartOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full px-5 py-3 font-semibold text-white shadow-lg"
        style={{ backgroundColor: theme }}
      >
        <ShoppingCart size={20} />
        <span>Keranjang</span>
        {count > 0 && <span className="ml-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs">{count}</span>}
      </button>

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setCartOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Keranjang Belanja</h2>
                <p className="text-xs text-slate-500">{store.store_name}</p>
              </div>
              <button onClick={() => setCartOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {items.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <ShoppingCart className="mx-auto mb-3 text-slate-300" size={40} />
                  <p className="font-medium text-slate-700">Keranjang masih kosong</p>
                  <p className="mt-1 text-sm">Yuk, pilih produk favorit Anda.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.product_id} className="flex gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {item.image_url ? <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-300"><Package size={20} /></div>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                        <p className="text-sm font-semibold" style={{ color: theme }}>{formatRupiah(item.price)}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <button onClick={() => updateQty(store.slug, item.product_id, item.qty - 1)} className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"><Minus size={14} /></button>
                          <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                          <button onClick={() => updateQty(store.slug, item.product_id, item.qty + 1)} disabled={item.qty >= item.stock} className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><Plus size={14} /></button>
                          <button onClick={() => removeItem(store.slug, item.product_id)} className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                        </div>
                        {item.qty >= item.stock && <p className="mt-1 text-[11px] text-amber-600">Mencapai batas stok tersedia.</p>}
                      </div>
                    </div>
                  ))}

                  <div className="border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-base font-bold text-slate-900">
                      <span>Total</span>
                      <span style={{ color: theme }}>{formatRupiah(total)}</span>
                    </div>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-3 border-t border-slate-100 pt-4">
                    <h3 className="text-sm font-semibold text-slate-900">Data Pemesan</h3>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Nama Lengkap <span className="text-rose-500">*</span></label>
                      <div className="relative">
                        <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} required className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100" placeholder="Nama Anda" />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">No. WhatsApp <span className="text-rose-500">*</span></label>
                      <div className="relative">
                        <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} required className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100" placeholder="Contoh: 081234567890" />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Alamat Pengiriman / Catatan <span className="text-rose-500">*</span></label>
                      <div className="relative">
                        <MapPin size={15} className="absolute left-3 top-3 text-slate-400" />
                        <textarea value={buyerAddress} onChange={(e) => setBuyerAddress(e.target.value)} required rows={2} className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100" placeholder="Tulis alamat lengkap atau catatan pengiriman" />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Catatan tambahan (opsional)</label>
                      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100" placeholder="Contoh: Tolong kirim siang hari" />
                    </div>

                    {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

                    <button type="submit" disabled={submitting || items.length === 0} className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-70" style={{ backgroundColor: theme }}>
                      <MessageCircle size={18} />
                      {submitting ? 'Memproses pesanan...' : 'Pesan via WhatsApp'}
                    </button>
                    <p className="text-center text-[11px] text-slate-500">Pesanan akan dicatat dan Anda akan diarahkan ke WhatsApp toko.</p>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fallback bila WhatsApp tidak terbuka otomatis */}
      {waLink && (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-slate-200 bg-white p-4 shadow-2xl">
          <div className="mx-auto flex max-w-md flex-col gap-2">
            <p className="text-center text-sm text-slate-600">
              Pesanan berhasil dibuat. Jika WhatsApp tidak terbuka otomatis, klik tombol di bawah.
            </p>
            <a
              href={waLink}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-white"
              style={{ backgroundColor: theme }}
            >
              <MessageCircle size={18} />
              Buka WhatsApp Sekarang
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
