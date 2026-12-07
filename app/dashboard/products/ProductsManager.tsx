'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah } from '@/lib/utils';
import type { Category, Product } from '@/lib/types';
import { Plus, Search, Pencil, Minus, ImageIcon, Loader2, X, Package } from '@/components/icons';

type FormState = {
  id?: string;
  name: string;
  price: string;
  discount_price: string;
  stock: string;
  sku: string;
  description: string;
  category_id: string;
  image_url: string;
  is_available: boolean;
};

const emptyForm: FormState = {
  name: '', price: '', discount_price: '', stock: '0', sku: '', description: '', category_id: '', image_url: '', is_available: true,
};

export default function ProductsManager({
  storeId, userId, initialProducts, initialCategories,
}: { storeId: string; userId: string; initialProducts: Product[]; initialCategories: Category[] }) {
  const supabase = createClient();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);
  const [stockBusy, setStockBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = filterCat === 'all' ? true : filterCat === 'none' ? !p.category_id : p.category_id === filterCat;
      return matchSearch && matchCat;
    });
  }, [products, search, filterCat]);

  const openAdd = () => { setForm(emptyForm); setError(null); setNewCatName(''); setModalOpen(true); };
  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      price: String(p.price),
      discount_price: p.discount_price != null ? String(p.discount_price) : '',
      stock: String(p.stock),
      sku: p.sku || '',
      description: p.description || '',
      category_id: p.category_id || '',
      image_url: p.image_url || '',
      is_available: p.is_available,
    });
    setError(null);
    setNewCatName('');
    setModalOpen(true);
  };

  const uploadImage = async (file: File) => {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${userId}/${storeId}/products/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('store-assets').upload(path, file, { upsert: true });
    if (upErr) throw upErr;
    const { data } = supabase.storage.from('store-assets').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, image_url: url }));
    } catch {
      setError('Gagal mengunggah gambar produk. Silakan coba lagi.');
    } finally {
      setUploading(false);
    }
  };

  const createCategoryInline = async () => {
    const name = newCatName.trim();
    if (!name) return;
    setCreatingCat(true);
    setError(null);
    const { data, error } = await supabase.from('categories').insert({ store_id: storeId, name }).select('*').single();
    if (error) {
      setError('Gagal menambah kategori. Mungkin nama kategori sudah ada.');
      setCreatingCat(false);
      return;
    }
    const cat = data as Category;
    setCategories((prev) => [...prev, cat].sort((a, b) => a.name.localeCompare(b.name)));
    setForm((f) => ({ ...f, category_id: cat.id }));
    setNewCatName('');
    setCreatingCat(false);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      store_id: storeId,
      name: form.name.trim(),
      price: Number(form.price || 0),
      discount_price: form.discount_price === '' ? null : Number(form.discount_price),
      stock: Math.max(0, parseInt(form.stock || '0', 10)),
      sku: form.sku.trim() || null,
      description: form.description.trim() || null,
      category_id: form.category_id || null,
      image_url: form.image_url || null,
      is_available: form.is_available,
    };

    if (!payload.name) { setError('Nama produk wajib diisi.'); setSaving(false); return; }
    if (payload.price < 0) { setError('Harga tidak boleh negatif.'); setSaving(false); return; }

    if (form.id) {
      const { data, error } = await supabase.from('products').update(payload).eq('id', form.id).select('*, categories(name)').single();
      if (error) { setError('Gagal menyimpan perubahan produk.'); setSaving(false); return; }
      setProducts((prev) => prev.map((p) => (p.id === form.id ? (data as Product) : p)));
    } else {
      const { data, error } = await supabase.from('products').insert(payload).select('*, categories(name)').single();
      if (error) { setError('Gagal menambah produk. Silakan coba lagi.'); setSaving(false); return; }
      setProducts((prev) => [data as Product, ...prev]);
    }
    setSaving(false);
    setModalOpen(false);
  };

  const adjustStock = async (product: Product, delta: number) => {
    const next = Math.max(0, product.stock + delta);
    if (next === product.stock) return;
    setStockBusy(product.id);
    const { error } = await supabase.from('products').update({ stock: next }).eq('id', product.id);
    if (!error) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stock: next } : p)));
    }
    setStockBusy(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama produk..." className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
            <option value="all">Semua Kategori</option>
            <option value="none">Tanpa Kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <button onClick={openAdd} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
          <Plus size={16} /> Tambah Produk
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Package className="mx-auto text-slate-300" size={40} />
          <p className="mt-3 font-medium text-slate-700">Belum ada produk</p>
          <p className="mt-1 text-sm text-slate-500">Tambahkan produk pertama Anda agar bisa mulai menerima pesanan.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const catName = Array.isArray(p.categories) ? p.categories[0]?.name : p.categories?.name;
            const out = p.stock <= 0;
            return (
              <div key={p.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300"><ImageIcon size={40} /></div>
                  )}
                  {out && <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white">Stok Habis</span>}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{p.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{catName || 'Tanpa kategori'}</p>
                    </div>
                    <button onClick={() => openEdit(p)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700" title="Ubah produk">
                      <Pencil size={16} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      {p.discount_price != null && p.discount_price < p.price ? (
                        <div>
                          <p className="text-sm font-bold text-emerald-700">{formatRupiah(Number(p.discount_price))}</p>
                          <p className="text-xs text-slate-400 line-through">{formatRupiah(Number(p.price))}</p>
                        </div>
                      ) : (
                        <p className="text-sm font-bold text-emerald-700">{formatRupiah(Number(p.price))}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => adjustStock(p, -1)} disabled={stockBusy === p.id || p.stock <= 0} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                        <Minus size={14} />
                      </button>
                      <span className="min-w-[28px] text-center text-sm font-semibold text-slate-800">{stockBusy === p.id ? '...' : p.stock}</span>
                      <button onClick={() => adjustStock(p, 1)} disabled={stockBusy === p.id} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{form.id ? 'Ubah Produk' : 'Tambah Produk Baru'}</h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={saveProduct} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Nama Produk <span className="text-rose-500">*</span></label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Contoh: Keripik Pisang Manis" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Harga (Rp) <span className="text-rose-500">*</span></label>
                  <input type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="15000" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Harga Diskon (opsional)</label>
                  <input type="number" min="0" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="12000" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Stok</label>
                  <input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">SKU (opsional)</label>
                  <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Contoh: KP-001" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Kategori</label>
                  <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
                    <option value="">Tanpa kategori</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <div className="mt-2 flex gap-2">
                    <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Buat kategori baru..." className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                    <button type="button" onClick={createCategoryInline} disabled={creatingCat || !newCatName.trim()} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50">
                      {creatingCat ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Tambah
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Deskripsi Produk</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Jelaskan detail produk Anda..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Foto Produk</label>
                  <div className="flex items-center gap-4">
                    <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      {form.image_url ? <img src={form.image_url} alt="Foto produk" className="h-full w-full object-cover" /> : <ImageIcon className="text-slate-300" size={28} />}
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                      {uploading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                      {uploading ? 'Mengunggah...' : 'Unggah Foto'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleImage} disabled={uploading} />
                    </label>
                    {form.image_url && <button type="button" onClick={() => setForm({ ...form, image_url: '' })} className="text-sm text-rose-600 hover:underline">Hapus foto</button>}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                    Tampilkan produk di toko
                  </label>
                </div>
              </div>
              {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Batal</button>
                <button type="submit" disabled={saving || uploading} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70">
                  {saving && <Loader2 size={16} className="animate-spin" />} Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

