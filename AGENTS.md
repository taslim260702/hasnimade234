# AGENTS.md - Platform Toko Gratis

## Ringkasan Proyek
Aplikasi multi-tenant untuk toko online, inventori, dan pembukuan sederhana.
- Framework: Next.js (App Router, TypeScript)
- Styling: Tailwind CSS
- Backend/Auth/DB/Storage: Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- State keranjang: Zustand (persist)

## Struktur Penting
- `app/` : route App Router (auth, dashboard, storefront publik)
- `lib/supabase/` : client Supabase (browser/server/middleware)
- `lib/` : utilitas (format Rupiah, helper)
- `components/` : komponen UI bersama
- `supabase/schema.sql` : skema database, trigger, RLS, bucket storage

## Konvensi Bahasa & UI
- Semua teks antarmuka pengguna, label, tombol, placeholder, pesan error ramah, dan pesan WhatsApp harus dalam Bahasa Indonesia yang natural dan sopan.
- Gunakan istilah: "Pemasukan", "Pengeluaran", "Laba Bersih", "Stok Habis", "Menunggu Konfirmasi".

## Aturan Format Rupiah (IDR)
- Simpan nilai uang sebagai `numeric` di database.
- Tampilkan dengan helper `formatRupiah(value: number)` yang mengembalikan format Indonesia, contoh: `Rp15.000`.
- Gunakan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`.
- Jangan tampilkan desimal untuk harga/nominal Rupiah.

## Konvensi Supabase & Multi-tenant
- Setiap data tenant diikat ke `stores.id` (`store_id`).
- Akses data dashboard harus dibatasi ke pemilik toko: `stores.user_id = auth.uid()`.
- RLS wajib aktif di semua tabel.
- Policy publik:
  - `SELECT` ke `stores` aktif, `categories`, `products`.
  - `INSERT` ke `orders` untuk checkout publik.
- Policy owner: CRUD penuh untuk `stores/categories/products/orders/transactions` milik sendiri.
- Bucket storage: `store-assets` (public read, authenticated upload/update/delete sesuai kebutuhan pemilik).

## Alur Bisnis Kunci
- Nomor WhatsApp dinormalisasi dari awalan `08` menjadi `628`.
- "Konfirmasi Lunas" pada pesanan:
  1. ubah status order ke `completed`
  2. kurangi stok produk sesuai item (stok minimum 0)
  3. buat transaksi `income` otomatis kategori `Penjualan Online`
- Checkout storefront:
  1. simpan order `pending`
  2. bersihkan keranjang
  3. buka WhatsApp dengan ringkasan invoice Bahasa Indonesia.

## Perintah
- Dev: `npm run dev`
- Build: `npm run build`
- Lint: `npm run lint`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
