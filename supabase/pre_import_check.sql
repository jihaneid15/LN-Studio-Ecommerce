-- Run ONLY this read-only query in the target project's SQL Editor as owner.
-- Seven rows expected. Review any false or NULL check. Catalog counts must be 0.
-- Counts for private tables are informational. No customer data is returned.
-- For full schema, grants and policy text also run verify_initial_schema.sql.
with counts(table_name, row_count, catalog) as (
  values
    ('categories', (select count(*) from public.categories), true),
    ('products', (select count(*) from public.products), true),
    ('product_variants', (select count(*) from public.product_variants), true),
    ('product_images', (select count(*) from public.product_images), true),
    ('orders', (select count(*) from public.orders), false),
    ('order_items', (select count(*) from public.order_items), false),
    ('admin_users', (select count(*) from public.admin_users), false)
), targets as (
  select n.*, c.oid, c.relrowsecurity, c.relowner
  from counts n join pg_class c on c.relname=n.table_name
    and c.relnamespace='public'::regnamespace and c.relkind='r'
), policies as (
  -- Compare both catalog write predicates to migration 001. Formatting differences
  -- across PostgreSQL versions may require manual comparison of the policy text.
  select p.*, regexp_replace(replace(p.qual,'public.admin_users','admin_users'),
    '[[:space:]]+', '', 'g') as predicate
  from pg_policies p where p.schemaname='public'
)
select t.table_name, t.row_count,
  not row_security_active(t.oid) as unfiltered_counts,
  not t.catalog or t.row_count=0 as empty_if_catalog,
  t.relrowsecurity as rls_enabled,
  not exists (
    select from pg_roles r where r.rolname in ('anon','authenticated') and (
      r.rolsuper or r.rolbypassrls or pg_has_role(r.oid,t.relowner,'USAGE')
      or has_table_privilege(r.oid,t.oid,'TRUNCATE,REFERENCES,TRIGGER')
      or has_any_column_privilege(r.oid,t.oid,'REFERENCES')
      or has_table_privilege(r.oid,t.oid,'SELECT') <> (t.catalog or r.rolname='authenticated')
      or (r.rolname='anon' and not t.catalog and has_any_column_privilege(r.oid,t.oid,'SELECT'))
      or ((r.rolname='anon' or not t.catalog) and (
        has_any_column_privilege(r.oid,t.oid,'INSERT,UPDATE')
        or has_table_privilege(r.oid,t.oid,'DELETE')))
      or (r.rolname='authenticated' and t.catalog and not (
        has_table_privilege(r.oid,t.oid,'INSERT') and has_table_privilege(r.oid,t.oid,'UPDATE')
        and has_table_privilege(r.oid,t.oid,'DELETE')))
    )
  ) as api_grants_ok,
  (select count(*) from policies p where p.tablename=t.table_name and p.cmd <> 'SELECT')
    = (case when t.catalog then 1 else 0 end)
    and (not t.catalog or exists (
      select from policies p where p.tablename=t.table_name and p.policyname='catalog_admin'
        and p.cmd='ALL' and p.roles=array['authenticated']::name[]
        and p.permissive='PERMISSIVE' and p.qual=p.with_check
        and p.predicate='(EXISTS(SELECT1FROMadmin_usersaWHERE(a.user_id=(SELECTauth.uid()ASuid))))'
    )) as write_policies_ok,
  not exists (select from pg_trigger g where g.tgrelid=t.oid and not g.tgisinternal
    and (g.tgtype::int & 4) <> 0 and g.tgenabled <> 'D') as no_extra_insert_triggers
from targets t order by t.table_name;
