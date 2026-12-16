-- Read-only inspection for 001_initial_schema.sql. Run as SQL Editor owner.
-- Returns one row per expected table, even if the table is absent.
-- Expect present, rls_enabled, has_primary_key and timestamp_trigger to be true.
-- Inspect policy roles, USING and WITH CHECK alongside effective privileges.
-- Catalog: anon SELECT, authenticated CRUD subject to RLS.
-- Private tables: anon none, authenticated SELECT subject to RLS.
-- Neither API role should have TRUNCATE, REFERENCES or TRIGGER privileges.
with expected(table_name, expected_policies, expected_fks) as (
  values
    ('categories', array['catalog_admin','visible_categories'], 0),
    ('products', array['catalog_admin','visible_products'], 1),
    ('product_variants', array['catalog_admin','visible_variants'], 1),
    ('product_images', array['catalog_admin','visible_images'], 1),
    ('orders', array['orders_admin_read'], 1),
    ('order_items', array['orders_admin_read'], 2),
    ('admin_users', array['own_membership'], 1)
), targets as (
  select e.*, c.oid, c.relrowsecurity, c.relacl, c.relowner
  from expected e
  left join pg_class c on c.relname = e.table_name
    and c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
)
select t.table_name, t.oid is not null as present, t.relrowsecurity as rls_enabled,
  exists (select 1 from pg_constraint k where k.conrelid=t.oid and k.contype='p') as has_primary_key,
  (select count(*) from pg_constraint k where k.conrelid=t.oid and k.contype='f'
    and k.convalidated) = t.expected_fks as expected_fk_count,
  exists (select 1 from pg_trigger g where g.tgrelid=t.oid and g.tgname='stamp_update'
    and g.tgenabled in ('O','A')) as timestamp_trigger,
  (select array_agg(p.policyname::text order by p.policyname) from pg_policies p
    where p.schemaname='public' and p.tablename=t.table_name) = t.expected_policies as expected_policy_names,
  (select jsonb_object_agg(r.role_name, array(
      select privilege from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) as a(privilege)
      where has_table_privilege(r.role_name::name,t.oid,privilege)
    )) from (values ('anon'),('authenticated'),('service_role')) as r(role_name)
  ) as effective_table_privileges,
  (select jsonb_agg(jsonb_build_object('role',case when a.grantee=0 then 'PUBLIC'
      else pg_get_userbyid(a.grantee) end,'privilege',a.privilege_type,'grantable',a.is_grantable))
    from aclexplode(coalesce(t.relacl,acldefault('r',t.relowner))) a
    where a.grantee <> t.relowner) as explicit_nonowner_grants,
  (select jsonb_object_agg(p.policyname,jsonb_build_object('roles',p.roles,'command',p.cmd,
      'mode',p.permissive,'using',p.qual,'with_check',p.with_check))
    from pg_policies p where p.schemaname='public' and p.tablename=t.table_name) as policies,
  (select jsonb_object_agg(k.conname,pg_get_constraintdef(k.oid))
    from pg_constraint k where k.conrelid=t.oid) as constraints,
  (select jsonb_object_agg(i.indexname,i.indexdef) from pg_indexes i
    where i.schemaname='public' and i.tablename=t.table_name) as indexes,
  (select jsonb_object_agg(a.attname,jsonb_build_object('type',format_type(a.atttypid,a.atttypmod),
      'required',a.attnotnull,'default_or_expression',pg_get_expr(d.adbin,d.adrelid),
      'column_grants',a.attacl))
    from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
    where a.attrelid=t.oid and a.attnum>0 and not a.attisdropped) as columns
from targets t order by t.table_name;
