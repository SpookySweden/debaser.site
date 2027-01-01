-- Everything change B could leave behind, as lines: the public functions, rules, columns, constraints, indexes and grants.
select 'function ' || pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' order by p.proname, pg_get_function_identity_arguments(p.oid);
select 'policy ' || tablename || ' | ' || policyname || ' | ' || permissive || ' | ' || cmd || ' | ' || roles::text || ' | ' || coalesce(qual, '-') || ' | ' || coalesce(with_check, '-') from pg_policies where schemaname = 'public' order by tablename, policyname;
select 'column ' || table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '-') from information_schema.columns where table_schema = 'public' order by table_name, column_name;
select 'constraint ' || conrelid::regclass || ' ' || conname || ' ' || pg_get_constraintdef(oid) from pg_constraint where connamespace = 'public'::regnamespace order by conrelid::regclass::text, conname;
select 'index ' || indexdef from pg_indexes where schemaname = 'public' order by indexname;
select 'may call ' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') ' || coalesce(p.proacl::text, 'default') from pg_proc p where p.pronamespace = 'public'::regnamespace order by p.proname, pg_get_function_identity_arguments(p.oid);
select 'may write ' || grantee || ' ' || privilege_type || ' ' || table_name || '.' || column_name from information_schema.column_privileges where table_schema = 'public' and grantee in ('anon', 'authenticated') order by 1;
