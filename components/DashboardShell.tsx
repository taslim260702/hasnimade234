'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  LayoutDashboard, Package, ShoppingBag, Wallet, Settings, LogOut, Store, ExternalLink, Menu, X,
} from '@/components/icons';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { href: '/dashboard/products', label: 'Produk & Stok', icon: Package },
  { href: '/dashboard/orders', label: 'Pesanan', icon: ShoppingBag },
  { href: '/dashboard/finance', label: 'Keuangan', icon: Wallet },
  { href: '/dashboard/settings', label: 'Pengaturan Toko', icon: Settings },
];

function NavLinks({ pathname, onClick }: { pathname: string; onClick?: () => void }) {
  return (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Icon size={18} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function DashboardShell({
  children,
  storeName,
}: {
  children: React.ReactNode;
  storeName: string;
  storeSlug: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 font-bold text-emerald-700">
          <Store size={20} />
          <span className="truncate text-sm">{storeName || 'Dasbor Admin'}</span>
        </div>
        <button onClick={() => setOpen((v) => !v)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <NavLinks pathname={pathname} onClick={() => setOpen(false)} />
          <div className="mt-3 border-t border-slate-100 pt-3 space-y-1">
            <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
              <ExternalLink size={18} /> Lihat Toko
            </a>
            <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50">
              <LogOut size={18} /> Keluar
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
          <div className="flex h-full flex-col px-4 py-5">
            <div className="mb-6 flex items-center gap-2 px-2 font-bold text-emerald-700">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Store size={20} />
              </div>
              <div className="min-w-0">
                <div className="text-sm leading-tight text-slate-900">Dasbor Admin</div>
                <div className="truncate text-xs font-normal text-slate-500">{storeName || 'Toko Anda'}</div>
              </div>
            </div>
            <div className="flex-1">
              <NavLinks pathname={pathname} />
            </div>
            <div className="space-y-1 border-t border-slate-100 pt-4">
              <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
                <ExternalLink size={18} /> Lihat Toko
              </a>
              <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50">
                <LogOut size={18} /> Keluar
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white px-1 py-1.5 lg:hidden">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium ${active ? 'text-emerald-700' : 'text-slate-500'}`}>
              <Icon size={18} />
              <span className="truncate">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
      <div className="h-20 lg:hidden" />
    </div>
  );
}
