begin;
set local lock_timeout = '5s';

-- Public information only. No private configuration or credentials.
create table public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null default 'L&N Studio' check (length(btrim(store_name)) between 1 and 100),
  contact_email text not null default '' check (length(contact_email)<=254),
  contact_phone text not null default '' check (length(contact_phone)<=32),
  shipping_fee numeric(12,2) not null default 80 check (shipping_fee between 0 and 9999999999.99),
  free_shipping_from numeric(12,2) not null default 2000 check (free_shipping_from between 0 and 9999999999.99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.store_settings default values;
create trigger stamp_update before update on public.store_settings
for each row execute function public.ln_stamp_update();
alter table public.store_settings enable row level security;
revoke all on public.store_settings from public, anon, authenticated, service_role;
grant select on public.store_settings to anon, authenticated;
grant update(store_name,contact_email,contact_phone,shipping_fee,free_shipping_from)
  on public.store_settings to authenticated;
create policy storefront_settings on public.store_settings for select to anon,authenticated using (true);
create policy admin_settings on public.store_settings for update to authenticated
  using (exists (select from public.admin_users where user_id=(select auth.uid())))
  with check (exists (select from public.admin_users where user_id=(select auth.uid())));

-- Keep privileged code outside exposed schemas. No direct order table writes for API roles.
create schema ln_private;
revoke all on schema ln_private from public, anon, authenticated;
grant usage on schema ln_private to anon, authenticated;

create function ln_private.checkout(request_id uuid, buyer jsonb, lines jsonb, delivery numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  customer text := btrim(buyer->>'name');
  telephone text := btrim(buyer->>'phone');
  destination text := btrim(buyer->>'address');
  existing public.orders%rowtype;
  settings public.store_settings%rowtype;
  basket jsonb;
  line record;
  product public.products%rowtype;
  photo text;
  amount numeric := 0;
  fee numeric;
  receipt uuid := gen_random_uuid();
begin
  if request_id is null or jsonb_typeof(lines) is distinct from 'array'
    or jsonb_typeof(buyer) is distinct from 'object' or delivery is null
    or length(coalesce(customer,'')) not between 2 and 120
    or length(coalesce(destination,'')) not between 8 and 600
    or coalesce(telephone,'') !~ '^[0-9+() -]{10,18}$' or telephone !~ '[0-9]' then
    raise exception 'invalid_checkout';
  end if;
  if jsonb_array_length(lines) not between 1 and 50 or octet_length(lines::text)>32768
    or exists (select from jsonb_to_recordset(lines)
      l(product_id text,size text,color text,qty integer,price numeric)
      where product_id is null or size is null or color is null or price is null
        or coalesce(qty,0) not between 1 and 100) then
    raise exception 'invalid_checkout';
  end if;

  select jsonb_agg(to_jsonb(b) order by b.product_id,b.size,b.color) into basket from (
    select product_id,size,color,price,sum(qty)::integer qty
    from jsonb_to_recordset(lines) l(product_id text,size text,color text,qty integer,price numeric)
    group by product_id,size,color,price
  ) b;
  -- Serialize retries, including a response lost after a successful commit.
  perform pg_advisory_xact_lock(hashtextextended(request_id::text,0));
  select * into existing from public.orders where idempotency_key=request_id;
  if found then
    if existing.customer_name<>customer or existing.phone<>telephone or existing.address<>destination
       or existing.shipping<>delivery or existing.customer_id is distinct from auth.uid()
       or basket is distinct from (
        select jsonb_agg(to_jsonb(b) order by b.product_id,b.size,b.color) from (
          select product_id,size,color,unit_price price,quantity qty
          from public.order_items where order_id=existing.id
        ) b
       ) then raise exception 'checkout_key_conflict'; end if;
    return existing.id;
  end if;

  select * into strict settings from public.store_settings where id for share;
  -- Lock all parents before stock, in a consistent order across carts.
  perform c.id from public.categories c join public.products p on p.category_id=c.id
    where p.id in (select x->>'product_id' from jsonb_array_elements(basket) x)
    order by c.id for share of c;
  perform p.id from public.products p
    where p.id in (select x->>'product_id' from jsonb_array_elements(basket) x)
    order by p.id for share;

  for line in select * from jsonb_to_recordset(basket)
    b(product_id text,size text,color text,qty integer,price numeric) order by product_id,size,color
  loop
    select p.* into product from public.products p join public.categories c on c.id=p.category_id
      where p.id=line.product_id and p.is_active and p.archived_at is null and c.is_active;
    if not found or product.price<>line.price then raise exception 'catalog_changed'; end if;
    update public.product_variants set stock_quantity=stock_quantity-line.qty
      where product_id=line.product_id and size=line.size and color=line.color
      and is_active and line.qty<=100 and stock_quantity>=line.qty;
    if not found then raise exception 'stock_changed'; end if;
    amount:=amount + product.price*line.qty;
  end loop;
  fee:=case when amount>=settings.free_shipping_from then 0 else settings.shipping_fee end;
  if delivery<>fee then raise exception 'catalog_changed'; end if;
  insert into public.orders(id,idempotency_key,customer_id,customer_name,phone,address,subtotal,shipping)
    values(receipt,request_id,auth.uid(),customer,telephone,destination,amount,fee);
  for line in select * from jsonb_to_recordset(basket) b(product_id text,size text,color text,qty integer)
  loop
    select image_path into photo from public.product_images
      where product_id=line.product_id and is_active and (color=line.color or color is null)
      order by color nulls last,display_order limit 1;
    if photo is null then raise exception 'catalog_changed'; end if;
    insert into public.order_items(order_id,product_id,size,color,name_en,name_ar,image_path,quantity,unit_price)
      select receipt,id,line.size,line.color,name_en,name_ar,photo,line.qty,price
      from public.products where id=line.product_id;
  end loop;
  return receipt;
end;
$$;

create function public.place_store_order(request_id uuid,buyer jsonb,lines jsonb,delivery numeric)
returns uuid language sql security invoker set search_path='' as $$
  select ln_private.checkout(request_id,buyer,lines,delivery);
$$;

create function ln_private.change_status(order_key uuid, previous_status text, next_status text)
returns text language plpgsql security definer set search_path='' as $$
declare
  current_status text;
  item record;
begin
  if not exists(select from public.admin_users where user_id=auth.uid()) then
    raise exception 'Administrator required' using errcode='42501';
  end if;
  select status into current_status from public.orders where id=order_key for update;
  if not found or current_status is distinct from previous_status then raise exception 'order_changed'; end if;
  if next_status is null or not (
    (current_status='pending' and next_status in ('confirmed','cancelled')) or
    (current_status='confirmed' and next_status in ('shipped','cancelled')) or
    (current_status='shipped' and next_status='delivered')
  ) then raise exception 'invalid_transition'; end if;
  if next_status='cancelled' then
    for item in select * from public.order_items where order_id=order_key order by product_id,size,color
    loop
      update public.product_variants set stock_quantity=stock_quantity+item.quantity
        where product_id=item.product_id and size=item.size and color=item.color;
      if not found then raise exception 'missing_variant'; end if;
    end loop;
  end if;
  update public.orders set status=next_status where id=order_key;
  return next_status;
end;
$$;

create function public.set_store_order_status(order_key uuid,previous_status text,next_status text)
returns text language sql security invoker set search_path='' as $$
  select ln_private.change_status(order_key,previous_status,next_status);
$$;
revoke all on function ln_private.checkout(uuid,jsonb,jsonb,numeric),
  public.place_store_order(uuid,jsonb,jsonb,numeric),ln_private.change_status(uuid,text,text),
  public.set_store_order_status(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function ln_private.checkout(uuid,jsonb,jsonb,numeric),
  public.place_store_order(uuid,jsonb,jsonb,numeric) to anon,authenticated;
grant execute on function ln_private.change_status(uuid,text,text),
  public.set_store_order_status(uuid,text,text) to authenticated;
commit;
