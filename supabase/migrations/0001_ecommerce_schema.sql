create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  number integer,
  page integer,
  name text not null,
  price text not null,
  price_number numeric(10,2) not null check (price_number >= 0),
  status text not null default 'Disponível',
  variants integer not null default 1,
  skus text,
  link text,
  image text,
  type text not null default 'Perfumaria',
  size text not null default 'Outro',
  aroma text not null default 'Assinatura',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending_payment',
  payment_status text not null default 'pending',
  payment_provider text,
  payment_reference text,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  shipping_address jsonb not null default '{}'::jsonb,
  shipping_provider text,
  shipping_service text,
  shipping_amount integer not null default 0,
  subtotal_amount integer not null default 0,
  total_amount integer not null default 0,
  tracking_code text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text references public.products(id),
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_amount integer not null check (unit_amount >= 0),
  total_amount integer not null check (total_amount >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.payment_events (
  id text primary key,
  provider text not null,
  event_type text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  service text,
  tracking_code text,
  label_url text,
  status text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_profiles_updated_at on public.profiles;
create trigger touch_profiles_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists touch_products_updated_at on public.products;
create trigger touch_products_updated_at
before update on public.products
for each row execute function public.touch_updated_at();

drop trigger if exists touch_orders_updated_at on public.orders;
create trigger touch_orders_updated_at
before update on public.orders
for each row execute function public.touch_updated_at();

drop trigger if exists touch_shipments_updated_at on public.shipments;
create trigger touch_shipments_updated_at
before update on public.shipments
for each row execute function public.touch_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'staff')
  );
$$;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_events enable row level security;
alter table public.shipments enable row level security;

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
on public.profiles for select
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_self_or_admin" on public.profiles;
create policy "profiles_update_self_or_admin"
on public.profiles for update
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active"
on public.products for select
using (active = true);

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write"
on public.products for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "orders_customer_read_by_email" on public.orders;
create policy "orders_customer_read_by_email"
on public.orders for select
using ((auth.jwt() ->> 'email') = customer_email or public.is_admin());

drop policy if exists "order_items_customer_read" on public.order_items;
create policy "order_items_customer_read"
on public.order_items for select
using (
  public.is_admin()
  or exists (
    select 1 from public.orders
    where orders.id = order_items.order_id
      and orders.customer_email = (auth.jwt() ->> 'email')
  )
);

drop policy if exists "shipments_customer_read" on public.shipments;
create policy "shipments_customer_read"
on public.shipments for select
using (
  public.is_admin()
  or exists (
    select 1 from public.orders
    where orders.id = shipments.order_id
      and orders.customer_email = (auth.jwt() ->> 'email')
  )
);

drop policy if exists "payment_events_admin_read" on public.payment_events;
create policy "payment_events_admin_read"
on public.payment_events for select
using (public.is_admin());

create index if not exists products_active_type_idx on public.products(active, type);
create index if not exists products_aroma_idx on public.products(aroma);
create index if not exists orders_customer_email_idx on public.orders(customer_email);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists order_items_order_id_idx on public.order_items(order_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'role', 'customer'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
