'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { slugify, normalizeWhatsapp } from '@/lib/utils';
import { Loader2 } from '@/components/icons';

export default function SetupForm({ userId }: { userId: string; defaultEmail: string }) {
  const router = useRouter();
  const [storeName, setStoreName] = useState('');
  const [slug, setSlug] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onNameChange = (v: string) => {
    setStoreName(v);
    setSlug((prev) => {
      // auto-update only if user hasn't manually diverged much; simple approach: always derive when empty or was derived
      const derived = slugify(v);
      if (!prev || prev === slugify(storeName)) return derived;
      return prev;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const normalizedWa = normalizeWhatsapp(whatsapp);
    const finalSlug = slugify(slug || storeName);

    if (!finalSlug) {
      setError('Tautan toko tidak valid. Mohon isi nama toko dengan benar.');
      setLoading(false);
      return;
    }
    if (normalizedWa.length < 10) {
      setError('Nomor WhatsApp tidak valid. Contoh: 081234567890.');
      setLoading(false);
      return;
    }

    const { error } = await supabase.from('stores').insert({
      user_id: userId,
      store_name: storeName.trim(),
      slug: finalSlug,
      whatsapp_number: normalizedWa,
      description: description.trim() || null,
      theme_color: '#0F172A',
      is_active: true,
    });

    if (error) {
      if (error.message.toLowerCase().includes('duplicate') || error.code === '23505') {
        setError('Tautan toko sudah digunakan. Silakan pilih tautan lain.');
      } else {
        setError('Gagal membuat toko. Silakan coba lagi.');
      }
      setLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Nama Toko <span className="text-rose-500">*</span></label>
        <input value={storeName} onChange={(e) => onNameChange(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Contoh: Toko Berkah Jaya" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Tautan Toko (Slug) <span className="text-rose-500">*</span></label>
        <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
          <span className="border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">/toko/</span>
          <input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} required className="w-full rounded-r-lg px-3 py-2.5 text-sm outline-none" placeholder="toko-berkah-jaya" />
        </div>
        <p className="mt-1 text-xs text-slate-500">Gunakan huruf kecil, angka, dan tanda hubung.</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Nomor WhatsApp <span className="text-rose-500">*</span></label>
        <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Contoh: 081234567890" />
        <p className="mt-1 text-xs text-slate-500">Nomor akan diformat otomatis ke format internasional (62...).</p>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Deskripsi Singkat (opsional)</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" placeholder="Ceritakan sedikit tentang toko Anda..." />
      </div>
      {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
      <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-70">
        {loading && <Loader2 size={16} className="animate-spin" />} Simpan & Buat Toko
      </button>
    </form>
  );
}

