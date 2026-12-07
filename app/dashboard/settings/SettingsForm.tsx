'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { slugify, normalizeWhatsapp } from '@/lib/utils';
import type { Store } from '@/lib/types';
import { Loader2, Upload, ImageIcon } from '@/components/icons';

export default function SettingsForm({ store }: { store: Store }) {
  const router = useRouter();
  const supabase = createClient();
  const [storeName, setStoreName] = useState(store.store_name);
  const [slug, setSlug] = useState(store.slug);
  const [whatsapp, setWhatsapp] = useState(store.whatsapp_number.startsWith('62') ? '0' + store.whatsapp_number.slice(2) : store.whatsapp_number);
  const [description, setDescription] = useState(store.description || '');
  const [themeColor, setThemeColor] = useState(store.theme_color || '#0F172A');
  const [logoUrl, setLogoUrl] = useState(store.logo_url || '');
  const [bannerUrl, setBannerUrl] = useState(store.banner_url || '');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const uploadImage = async (file: File, kind: 'logo' | 'banner') => {
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${store.user_id}/${store.id}/${kind}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('store-assets').upload(path, file, { upsert: true });
    if (upErr) throw upErr;
    const { data } = supabase.storage.from('store-assets').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError(null);
    try {
      const url = await uploadImage(file, 'logo');
      setLogoUrl(url);
    } catch {
      setError('Gagal mengunggah logo. Silakan coba lagi.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    setError(null);
    try {
      const url = await uploadImage(file, 'banner');
      setBannerUrl(url);
    } catch {
      setError('Gagal mengunggah banner. Silakan coba lagi.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    const normalizedWa = normalizeWhatsapp(whatsapp);
    const finalSlug = slugify(slug);
    if (!finalSlug) {
      setError('Tautan toko tidak valid.');
      setLoading(false);
      return;
    }
    if (normalizedWa.length < 10) {
      setError('Nomor WhatsApp tidak valid.');
      setLoading(false);
      return;
    }
    const { error } = await supabase.from('stores').update({
      store_name: storeName.trim(),
      slug: finalSlug,
      whatsapp_number: normalizedWa,
      description: description.trim() || null,
      theme_color: themeColor,
      logo_url: logoUrl || null,
      banner_url: bannerUrl || null,
    }).eq('id', store.id);

    if (error) {
      if (error.code === '23505') setError('Tautan toko sudah digunakan. Silakan pilih tautan lain.');
      else setError('Gagal menyimpan pengaturan. Silakan coba lagi.');
      setLoading(false);
      return;
    }
    setSuccess('Pengaturan toko berhasil disimpan.');
    setLoading(false);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Nama Toko</label>
          <input value={storeName} onChange={(e) => setStoreName(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Tautan Toko (Slug)</label>
          <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
            <span className="border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">/toko/</span>
            <input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} required className="w-full rounded-r-lg px-3 py-2.5 text-sm outline-none" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Nomor WhatsApp</label>
          <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="08xxxxxxxxxx" />
          <p className="mt-1 text-xs text-slate-500">Akan disimpan sebagai format 62...</p>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Deskripsi Toko</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Ceritakan tentang toko Anda..." />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Warna Tema Toko</label>
          <div className="flex items-center gap-3">
            <input type="color" value={themeColor} onChange={(e) => setThemeColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white p-1" />
            <input value={themeColor} onChange={(e) => setThemeColor(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
          </div>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Logo Toko</label>
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {logoUrl ? <img src={logoUrl} alt="Logo toko" className="h-full w-full object-cover" /> : <ImageIcon className="text-slate-300" size={28} />}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {uploadingLogo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {uploadingLogo ? 'Mengunggah...' : 'Unggah Logo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleLogo} disabled={uploadingLogo} />
            </label>
          </div>
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Banner Toko</label>
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-32 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {bannerUrl ? <img src={bannerUrl} alt="Banner toko" className="h-full w-full object-cover" /> : <ImageIcon className="text-slate-300" size={28} />}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {uploadingBanner ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {uploadingBanner ? 'Mengunggah...' : 'Unggah Banner'}
              <input type="file" accept="image/*" className="hidden" onChange={handleBanner} disabled={uploadingBanner} />
            </label>
          </div>
        </div>
      </div>

      {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</div>}

      <div className="flex justify-end">
        <button type="submit" disabled={loading || uploadingLogo || uploadingBanner} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-70">
          {loading && <Loader2 size={16} className="animate-spin" />} Simpan Perubahan
        </button>
      </div>
    </form>
  );
}

