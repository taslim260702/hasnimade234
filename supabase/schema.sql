-- Schema untuk Platform Toko Gratis (multi-tenant)
create extension if not exists "pgcrypto";

-- =========================
-- TABLES
-- =========================
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  store_name text not null,
  slug text not null unique,
  description text,
  whatsapp_number text not null,
  logo_url text,
  banner_url text,
  theme_color text not null default '#0F172A',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (store_id, name)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text,
  price numeric(12,2) not null check (price >= 0),
  discount_price numeric(12,2) check (discount_price is null or discount_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  sku text,
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  buyer_name text not null,
  buyer_phone text not null,
  buyer_address text not null,
  notes text,
  items_json jsonb not null default '[]'::jsonb,
  total_amount numeric(12,2) not null check (total_amount >= 0),
  status text not null default 'pending' check (status in ('pending','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  type text not null check (type in ('income','expense')),
  category text not null,
  description text,
  amount numeric(12,2) not null check (amount >= 0),
  transaction_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- =========================
-- INDEXES
-- =========================
create index if not exists idx_stores_user_id on public.stores(user_id);
create index if not exists idx_stores_slug on public.stores(slug);
create index if not exists idx_categories_store_id on public.categories(store_id);
create index if not exists idx_products_store_id on public.products(store_id);
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_products_store_created on public.products(store_id, created_at desc);
create index if not exists idx_orders_store_id on public.orders(store_id);
create index if not exists idx_orders_store_status on public.orders(store_id, status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_transactions_store_id on public.transactions(store_id);
create index if not exists idx_transactions_store_date on public.transactions(store_id, transaction_date desc);
create index if not exists idx_transactions_order_id on public.transactions(order_id);

-- =========================
-- TRIGGERS / HELPERS
-- =========================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.created_at = coalesce(new.created_at, now());
  return new;
end;
$$;

-- Keep slug lowercase & trimmed
create or replace function public.normalize_store_slug()
returns trigger
language plpgsql
as $$
begin
  new.slug := regexp_replace(lower(trim(new.slug)), '[^a-z0-9-]+', '-', 'g');
  new.slug := regexp_replace(new.slug, '(^-+|-+$)', '', 'g');
  return new;
end;
$$;

drop trigger if exists trg_normalize_store_slug on public.stores;
create trigger trg_normalize_store_slug
before insert or update of slug on public.stores
for each row execute function public.normalize_store_slug();

-- =========================
-- ROW LEVEL SECURITY
-- =========================
alter table public.stores enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.transactions enable row level security;

-- STORES
drop policy if exists "Public can view active stores" on public.stores;
create policy "Public can view active stores"
on public.stores for select
using (is_active = true);

drop policy if exists "Owners can view own store" on public.stores;
create policy "Owners can view own store"
on public.stores for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Owners can create own store" on public.stores;
create policy "Owners can create own store"
on public.stores for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Owners can update own store" on public.stores;
create policy "Owners can update own store"
on public.stores for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Owners can delete own store" on public.stores;
create policy "Owners can delete own store"
on public.stores for delete
to authenticated
using (auth.uid() = user_id);

-- CATEGORIES
drop policy if exists "Public can view categories" on public.categories;
create policy "Public can view categories"
on public.categories for select
using (exists (
  select 1 from public.stores s
  where s.id = categories.store_id and s.is_active = true
));

drop policy if exists "Owners can manage categories" on public.categories;
create policy "Owners can manage categories"
on public.categories for all
to authenticated
using (exists (
  select 1 from public.stores s
  where s.id = categories.store_id and s.user_id = auth.uid()
))
with check (exists (
  select 1 from public.stores s
  where s.id = categories.store_id and s.user_id = auth.uid()
));

-- PRODUCTS
drop policy if exists "Public can view available products of active stores" on public.products;
create policy "Public can view available products of active stores"
on public.products for select
using (exists (
  select 1 from public.stores s
  where s.id = products.store_id and s.is_active = true
));

drop policy if exists "Owners can manage products" on public.products;
create policy "Owners can manage products"
on public.products for all
to authenticated
using (exists (
  select 1 from public.stores s
  where s.id = products.store_id and s.user_id = auth.uid()
))
with check (exists (
  select 1 from public.stores s
  where s.id = products.store_id and s.user_id = auth.uid()
));

-- ORDERS
drop policy if exists "Public can create orders for active stores" on public.orders;
create policy "Public can create orders for active stores"
on public.orders for insert
to anon, authenticated
with check (exists (
  select 1 from public.stores s
  where s.id = orders.store_id and s.is_active = true
));

drop policy if exists "Owners can view orders" on public.orders;
create policy "Owners can view orders"
on public.orders for select
to authenticated
using (exists (
  select 1 from public.stores s
  where s.id = orders.store_id and s.user_id = auth.uid()
));

drop policy if exists "Owners can update orders" on public.orders;
create policy "Owners can update orders"
on public.orders for update
to authenticated
using (exists (
  select 1 from public.stores s
  where s.id = orders.store_id and s.user_id = auth.uid()
))
with check (exists (
  select 1 from public.stores s
  where s.id = orders.store_id and s.user_id = auth.uid()
));

drop policy if exists "Owners can delete orders" on public.orders;
create policy "Owners can delete orders"
on public.orders for delete
to authenticated
using (exists (
  select 1 from public.stores s
  where s.id = orders.store_id and s.user_id = auth.uid()
));

-- TRANSACTIONS
drop policy if exists "Owners can manage transactions" on public.transactions;
create policy "Owners can manage transactions"
on public.transactions for all
to authenticated
using (exists (
  select 1 from public.stores s
  where s.id = transactions.store_id and s.user_id = auth.uid()
))
with check (exists (
  select 1 from public.stores s
  where s.id = transactions.store_id and s.user_id = auth.uid()
));

-- =========================
-- STORAGE BUCKET: store-assets
-- =========================
insert into storage.buckets (id, name, public)
values ('store-assets', 'store-assets', true)
on conflict (id) do update set public = excluded.public;

-- Public read
drop policy if exists "Public read store assets" on storage.objects;
create policy "Public read store assets"
on storage.objects for select
to public
using (bucket_id = 'store-assets');

-- Authenticated upload
drop policy if exists "Authenticated upload store assets" on storage.objects;
create policy "Authenticated upload store assets"
on storage.objects for insert
to authenticated
with check (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- Authenticated update own files
drop policy if exists "Authenticated update own store assets" on storage.objects;
create policy "Authenticated update own store assets"
on storage.objects for update
to authenticated
using (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- Authenticated delete own files
drop policy if exists "Authenticated delete own store assets" on storage.objects;
create policy "Authenticated delete own store assets"
on storage.objects for delete
to authenticated
using (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text);
