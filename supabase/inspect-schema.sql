-- Read-only export of the database STRUCTURE. It reads no table rows.
-- Run in Supabase > SQL Editor, then copy the single JSON result cell.
-- Function bodies are included: check them for hardcoded keys before sharing.
select jsonb_pretty(jsonb_build_object(
  'columns', (
    select jsonb_agg(to_jsonb(c) order by c.table_name, c.ordinal_position)
    from (
      select table_name, ordinal_position, column_name, data_type, udt_name,
             is_nullable, column_default, is_identity
      from information_schema.columns
      where table_schema = 'public'
    ) c
  ),
  'constraints', (
    select jsonb_agg(jsonb_build_object(
      'table', conrelid::regclass::text,
      'name', conname,
      'definition', pg_get_constraintdef(oid)))
    from pg_constraint
    where connamespace = 'public'::regnamespace
  ),
  'indexes', (
    select jsonb_agg(indexdef) from pg_indexes where schemaname = 'public'
  ),
  'functions', (
    select jsonb_agg(jsonb_build_object(
      'definition', pg_get_functiondef(p.oid),
      'grants', p.proacl::text))
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind = 'f'
      and not exists (
        select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  ),
  'row_level_security', (
    select jsonb_agg(jsonb_build_object(
      'table', relname, 'enabled', relrowsecurity, 'grants', relacl::text))
    from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'v', 'm')
  ),
  'policies', (
    select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname = 'public'
  ),
  'triggers', (
    select jsonb_agg(pg_get_triggerdef(t.oid))
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    where c.relnamespace = 'public'::regnamespace and not t.tgisinternal
  ),
  'extensions', (select jsonb_agg(extname) from pg_extension)
)) as schema_export;
