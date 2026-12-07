'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Store, Loader2 } from '@/components/icons';

type Props = { mode: 'login' | 'register'; allowRegister?: boolean };

export default function AuthForm({ mode, allowRegister = false }: Props) {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next') || '/dashboard';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isLogin = mode === 'login';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    const supabase = createClient();

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError('Email atau kata sandi tidak sesuai. Silakan coba lagi.');
        setLoading(false);
        return;
      }
      // Full reload agar cookie sesi baru pasti terbaca server (hindari loop ke /login).
      window.location.assign(next);
    } else {
      if (!allowRegister) {
        setError('Pendaftaran admin baru tidak tersedia.');
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard/setup` },
      });
      if (error) {
        setError('Pendaftaran gagal. Pastikan email belum terdaftar dan kata sandi minimal 6 karakter.');
        setLoading(false);
        return;
      }
      if (data.session) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/dashboard/setup');
      } else {
        setInfo('Pendaftaran berhasil. Silakan cek email Anda untuk konfirmasi akun, lalu masuk.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-bold text-emerald-700">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Store size={20} />
          </div>
          <span className="text-lg">Toko Online</span>
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">{isLogin ? 'Masuk Admin' : 'Buat Akun Admin'}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isLogin
              ? 'Masuk untuk mengelola produk, pesanan, dan keuangan toko Anda.'
              : 'Buat akun admin pertama untuk mulai menyiapkan toko Anda.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                placeholder="nama@contoh.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Kata sandi</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                placeholder="Minimal 6 karakter"
              />
            </div>

            {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
            {info && <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</div>}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {isLogin ? 'Masuk' : 'Daftar Admin'}
            </button>
          </form>

          {allowRegister && (
            <p className="mt-5 text-center text-sm text-slate-600">
              {isLogin ? 'Belum ada akun admin? ' : 'Sudah punya akun admin? '}
              <Link href={isLogin ? '/register' : '/login'} className="font-semibold text-emerald-700 hover:underline">
                {isLogin ? 'Buat akun admin' : 'Masuk di sini'}
              </Link>
            </p>
          )}

          {!allowRegister && !isLogin && (
            <p className="mt-5 text-center text-sm text-slate-600">
              Pendaftaran admin baru dinonaktifkan.
            </p>
          )}
        </div>
        <p className="mt-4 text-center">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-700 hover:underline">Kembali ke toko</Link>
        </p>
      </div>
    </div>
  );
}
