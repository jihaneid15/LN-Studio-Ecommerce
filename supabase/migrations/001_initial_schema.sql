-- L&N Studio, Supabase PostgreSQL 15+. Run once as the trusted SQL Editor owner.
-- Fail on conflicting names rather than modifying an existing table or policy.
-- No catalog import, admin enrollment, checkout RPC or changes to auth.users.
begin;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_en text not null unique check (btrim(name_en) <> ''),
  name_ar text check (btrim(name_ar) <> ''),
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  -- Keep case-sensitive IDs such as d1, sA, bNew1 and custom-* verbatim.
  id text primary key check (id = btrim(id) and id <> ''),
  category_id uuid not null references public.categories(id) on delete restrict,
  name_en text not null check (btrim(name_en) <> ''),
  name_ar text not null check (btrim(name_ar) <> ''),
  description_en text,
  description_ar text,
  gender text,
  tags text[] not null default '{}',
  rating numeric(3,2) check (rating between 0 and 5),
  -- EGP. price is the selling price. old_price maps to oldPrice (compare-at price).
  price numeric(12,2) not null check (price >= 0 and price <> 'NaN'::numeric),
  old_price numeric(12,2) check (old_price >= price and old_price <> 'NaN'::numeric),
  -- Import hint only. A retired color need not be an active variant.
  legacy_stock_color text check (btrim(legacy_stock_color) <> ''),
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_order_idx on public.products(category_id, display_order, id);
create index products_active_price_idx on public.products(price, id) where is_active;

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  size text not null check (size <> '' and size = btrim(size)),
  color text not null check (color <> '' and color = btrim(color)),
  size_order integer not null default 0 check (size_order >= 0),
  color_order integer not null default 0 check (color_order >= 0),
  stock_quantity integer not null default 10 check (stock_quantity >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);
create index variants_active_color_idx on public.product_variants(product_id, color, size_order)
  where is_active;

-- A NULL color is the shared gallery (image followed by deduplicated images).
-- Prefer color-specific rows, ordered by display_order, falling back to shared rows.
-- One color gallery serves every size. Do not attach images to a particular size.
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  color text check (color <> '' and color = btrim(color)),
  image_path text not null check (btrim(image_path) <> ''),
  alt_en text,
  alt_ar text,
  display_order integer not null check (display_order >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (product_id, color, image_path),
  unique nulls not distinct (product_id, color, display_order) deferrable initially immediate
);

-- Guest checkout is possible without exposing guest orders. A future trusted
-- checkout transaction must supply the same idempotency key on a retry.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  customer_id uuid references auth.users(id) on delete set null,
  customer_name text not null check (char_length(btrim(customer_name)) >= 2),
  phone text not null check (phone ~ '^[0-9+() -]{10,18}$' and phone ~ '[0-9]'),
  address text not null check (char_length(btrim(address)) >= 8),
  payment_method text not null default 'cod' check (payment_method = 'cod'),
  status text not null default 'pending'
    check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  currency text not null default 'EGP' check (currency = 'EGP'),
  subtotal numeric(16,2) not null check (subtotal >= 0 and subtotal <> 'NaN'::numeric),
  shipping numeric(12,2) not null check (shipping >= 0 and shipping <> 'NaN'::numeric),
  total numeric(17,2) generated always as (subtotal + shipping) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders(customer_id, created_at desc);
create index orders_status_idx on public.orders(status, created_at desc);

-- Snapshot names, image, price and options. Retire sold variants instead of
-- deleting them or changing the identity that historical lines reference.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id text not null,
  size text not null,
  color text not null,
  name_en text not null check (btrim(name_en) <> ''),
  name_ar text not null check (btrim(name_ar) <> ''),
  image_path text check (btrim(image_path) <> ''),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0 and unit_price <> 'NaN'::numeric),
  line_total numeric(22,2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (product_id, size, color)
    references public.product_variants(product_id, size, color) on delete restrict,
  unique (order_id, product_id, size, color)
);
create index order_items_variant_idx on public.order_items(product_id, size, color);

-- Membership is managed only by the trusted database owner. No client writes,
-- including by current administrators. No reliance on user-editable JWT metadata.
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.ln_stamp_update() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.created_at := old.created_at;
  new.updated_at := statement_timestamp();
  return new;
end;
$$;
revoke all on function public.ln_stamp_update() from public, anon, authenticated, service_role;

-- Override inherited Supabase default grants only on these new objects.
do $setup$
declare
  table_name text;
begin
  foreach table_name in array array['categories','products','product_variants','product_images',
                                    'orders','order_items','admin_users']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', table_name);
    execute format('create trigger stamp_update before update on public.%I
                    for each row execute function public.ln_stamp_update()', table_name);
  end loop;
end;
$setup$;

grant select on public.categories, public.products, public.product_variants, public.product_images to anon;
grant select, insert, update, delete on public.categories, public.products,
  public.product_variants, public.product_images to authenticated;
grant select on public.admin_users, public.orders, public.order_items to authenticated;

create policy own_membership on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

-- Parent queries are also subject to RLS. An inactive ancestor hides descendants.
create policy visible_categories on public.categories for select to anon, authenticated
  using (is_active);
create policy visible_products on public.products for select to anon, authenticated
  using (is_active and exists (
    select 1 from public.categories c where c.id = products.category_id and c.is_active
  ));
create policy visible_variants on public.product_variants for select to anon, authenticated
  using (is_active and exists (
    select 1 from public.products p where p.id = product_variants.product_id and p.is_active
  ));
create policy visible_images on public.product_images for select to anon, authenticated
  using (is_active and exists (
    select 1 from public.product_variants v
    where v.product_id = product_images.product_id and v.is_active
      and (product_images.color is null or v.color = product_images.color)
  ));

-- The membership lookup runs as the caller and can only return their own row.
-- Both existing and proposed rows require membership for catalog modifications.
do $policies$
declare
  table_name text;
  member_check constant text := 'exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))';
begin
  foreach table_name in array array['categories','products','product_variants','product_images']
  loop
    execute format('create policy catalog_admin on public.%I for all to authenticated
                    using (%s) with check (%s)', table_name, member_check, member_check);
  end loop;
  foreach table_name in array array['orders','order_items']
  loop
    execute format('create policy orders_admin_read on public.%I for select to authenticated
                    using (%s)', table_name, member_check);
  end loop;
end;
$policies$;

-- Future checkout only: validate request ownership and idempotency, group lines
-- by (product_id, size, color), lock active category/product/variant rows in a
-- stable order, reprice from products, compute shipping (currently 80 EGP below
-- 2000, otherwise zero), and reject insufficient stock. Decrement with a guarded
-- UPDATE, check affected rows, and insert header and snapshots in one transaction.
-- Verify subtotal = sum(line_total) before commit. No client checkout grants here.
commit;
