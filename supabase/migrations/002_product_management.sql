-- Create the private product-images bucket through the Storage API separately.
begin;
alter table public.products add column archived_at timestamptz,
  add constraint archive_hidden check (archived_at is null or not is_active);

-- The existing policies on product_images also check parent and variant visibility.
create policy studio_image_read on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images' and exists (
  select 1 from public.product_images i where i.image_path = 'storage/' || objects.name
));
create policy studio_image_admin on storage.objects for select to authenticated
using (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users where user_id = (select auth.uid())
));
create policy studio_image_upload on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and name ~ '^[0-9a-f-]{36}[.](jpg|png|webp)$'
  and exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- One transaction. Keep historical variants and media rows, including IDs and alt text.
create function public.save_studio_product(item jsonb) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  pid text := item->>'id';
  state text := item->>'status';
  published boolean := state = 'published';
  cat uuid := (item->>'category_id')::uuid;
  previous timestamptz := (item->>'updated_at')::timestamptz;
begin
  if not exists (select from public.admin_users where user_id = auth.uid()) then
    raise exception 'Administrator required' using errcode = '42501';
  end if;
  if state is null or state not in ('draft','published','archived')
    or jsonb_typeof(item->'variants') is distinct from 'array'
    or jsonb_typeof(item->'images') is distinct from 'array' then
    raise exception 'Invalid product';
  end if;
  if published and not exists (select from public.categories where id=cat and is_active) then
    raise exception 'Inactive category';
  end if;
  if previous is null then
    insert into public.products(id,category_id,name_en,name_ar,description_en,description_ar,price,old_price,display_order,is_active)
    values(pid,cat,item->>'name_en',item->>'name_ar',item->>'description_en',item->>'description_ar',
      (item->>'price')::numeric,(item->>'old_price')::numeric,
      (select coalesce(max(display_order),-1)+1 from public.products),published);
  else
    update public.products set category_id=cat,name_en=item->>'name_en',name_ar=item->>'name_ar',
      description_en=item->>'description_en',description_ar=item->>'description_ar',
      price=(item->>'price')::numeric,old_price=(item->>'old_price')::numeric,
      is_active=published,archived_at=case when state='archived' then now() end
    where id=pid and updated_at=previous;
    if not found then raise exception 'Stale product' using errcode='40001'; end if;
    perform 1 from public.product_variants where product_id=pid for update;
    perform 1 from public.product_images where product_id=pid for update;
    if jsonb_typeof(item->'original_variants') is distinct from 'array'
       or jsonb_typeof(item->'original_images') is distinct from 'array'
       or (select count(*) from public.product_images where product_id=pid and is_active)
       <> jsonb_array_length(item->'original_images')
       or exists (select from public.product_images i where product_id=pid and is_active
         and not exists (select from jsonb_to_recordset(item->'original_images') a(id uuid,updated_at timestamptz)
           where a.id=i.id and a.updated_at=i.updated_at))
       or (select count(*) from public.product_variants where product_id=pid and is_active)
       <> jsonb_array_length(item->'original_variants')
       or exists (select from public.product_variants v where product_id=pid and is_active
         and not exists (select from jsonb_to_recordset(item->'original_variants') a(id uuid,updated_at timestamptz)
           where a.id=v.id and a.updated_at=v.updated_at)) then
      raise exception 'Stale inventory' using errcode='40001';
    end if;
  end if;

  update public.product_variants set is_active=false where product_id=pid and is_active;
  insert into public.product_variants(product_id,size,color,size_order,color_order,stock_quantity,is_active)
    select pid,size,color,size_order,color_order,stock_quantity,true
    from jsonb_to_recordset(item->'variants') v(size text,color text,size_order int,color_order int,stock_quantity int)
    on conflict (product_id,size,color) do update set is_active=true,
      size_order=excluded.size_order,color_order=excluded.color_order,stock_quantity=excluded.stock_quantity;

  if exists (select from jsonb_to_recordset(item->'images') i(image_path text)
    where not exists (select from public.product_images old where old.product_id=pid and old.image_path=i.image_path)
      and not (i.image_path like 'storage/%' and exists (select from storage.objects o
        where o.bucket_id='product-images' and 'storage/'||o.name=i.image_path))) then
    raise exception 'Unknown image';
  end if;
  -- Defer only the gallery position constraint so swaps are safe.
  set constraints public.product_images_product_id_color_display_order_key deferred;
  with positions as (
    select id,row_number() over (partition by color order by display_order,id) as n
    from public.product_images where product_id=pid
  )
  update public.product_images i set is_active=false,
    display_order=jsonb_array_length(item->'images')+positions.n
    from positions where i.id=positions.id;
  insert into public.product_images(product_id,color,image_path,display_order,is_active)
    select pid,color,image_path,display_order,true
    from jsonb_to_recordset(item->'images') i(color text,image_path text,display_order int)
    on conflict (product_id,color,image_path) do update set is_active=true,display_order=excluded.display_order;
  if published and (not exists (select from public.product_variants where product_id=pid and is_active)
    or exists (select from public.product_variants v where v.product_id=pid and v.is_active
      and not exists (select from public.product_images i where i.product_id=pid and i.is_active
        and (i.color is null or i.color=v.color)))) then
    raise exception 'Missing variant or gallery';
  end if;
  return pid;
end;
$$;
revoke all on function public.save_studio_product(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.save_studio_product(jsonb) to authenticated;
commit;
