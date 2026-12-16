-- Applies only to new orders. Completed idempotent retries return before INSERT.
begin;
set local lock_timeout = '5s';

create table ln_private.checkout_limits (
  client_hash bytea not null,
  placed_at timestamptz not null default clock_timestamp()
);
create index checkout_limit_time on ln_private.checkout_limits (placed_at);
create index checkout_limit_source on ln_private.checkout_limits (client_hash, placed_at);
alter table ln_private.checkout_limits enable row level security;
revoke all on ln_private.checkout_limits from public, anon, authenticated, service_role;

create function ln_private.limit_orders() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  headers jsonb := coalesce(nullif(current_setting('request.headers',true),'')::jsonb,'{}');
  source text := coalesce(nullif(headers->>'cf-connecting-ip',''),
                         split_part(headers->>'x-forwarded-for',',',1));
  digits text := regexp_replace(new.phone,'[^0-9]','','g');
  phone_hash bytea;
  network_hash bytea;
  cutoff timestamptz;
begin
  if length(digits) not between 10 and 15 then raise exception 'invalid_checkout'; end if;
  -- Normalize the Egyptian local and international forms to the same suffix.
  phone_hash := sha256(convert_to('tel:' || right(digits,10),'UTF8'));
  if nullif(btrim(source),'') is not null then
    begin
      network_hash := sha256(convert_to('ip:' || host(btrim(source)::inet),'UTF8'));
    exception when invalid_text_representation then
      network_hash := null;
    end;
  end if;
  -- Browser-supplied forwarding headers alone are not a trusted identity.
  -- Always enforce the phone limit, including on calls without proxy headers.
  perform pg_advisory_xact_lock(41004,hashtext(encode(phone_hash,'hex')));
  if network_hash is not null then
    perform pg_advisory_xact_lock(41005,hashtext(encode(network_hash,'hex')));
  end if;
  cutoff := clock_timestamp() - interval '15 minutes';
  if (select count(*) from ln_private.checkout_limits where client_hash=phone_hash and placed_at>cutoff)>=3
     or (select count(*) from ln_private.checkout_limits where client_hash=network_hash and placed_at>cutoff)>=12 then
    raise sqlstate 'PT429' using message='checkout_rate_limited';
  end if;
  -- Expired rows are removed on the next accepted order. Failed transactions
  -- discard both stock decrements and these entries together.
  delete from ln_private.checkout_limits where placed_at<=cutoff;
  insert into ln_private.checkout_limits(client_hash) values (phone_hash);
  if network_hash is not null then
    insert into ln_private.checkout_limits(client_hash) values (network_hash);
  end if;
  return new;
end;
$$;
revoke all on function ln_private.limit_orders() from public,anon,authenticated,service_role;
create trigger limit_checkout_orders before insert on public.orders
for each row execute function ln_private.limit_orders();
commit;
