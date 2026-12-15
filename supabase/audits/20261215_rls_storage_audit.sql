-- ==============================================================================
-- Audit: 20261215_rls_storage_audit.sql
-- Propósito: Auditoría integral SOLO LECTURA de RLS, privilegios, Storage,
--            funciones SECURITY DEFINER y vista previa de filas anómalas.
-- Seguridad: Contiene ÚNICAMENTE consultas SELECT (cero escrituras o DDL).
-- ==============================================================================

-- 1. Estado de Row Level Security (RLS) en todas las tablas del esquema public
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  t.rowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_tables t
JOIN pg_namespace n
  ON n.nspname = t.schemaname
JOIN pg_class c
  ON c.relnamespace = n.oid
 AND c.relname = t.tablename
WHERE t.schemaname = 'public'
ORDER BY t.tablename;

-- 2. Políticas RLS activas en todas las tablas del esquema public
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd, policyname;

-- 3. Privilegios de tabla para anon, authenticated y PUBLIC en esquema public
SELECT
  table_schema,
  table_name,
  grantee,
  privilege_type,
  is_grantable
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
ORDER BY table_name, grantee, privilege_type;

-- 4. Auditoría de Storage: buckets y políticas RLS sobre storage.objects / buckets
SELECT
  id AS bucket_id,
  name AS bucket_name,
  public AS is_public,
  file_size_limit,
  allowed_mime_types,
  created_at,
  updated_at
FROM storage.buckets
ORDER BY id;

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'storage'
ORDER BY tablename, cmd, policyname;

SELECT
  table_schema,
  table_name,
  grantee,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'storage'
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
ORDER BY table_name, grantee, privilege_type;

-- 5. Auditoría de funciones en esquema public (SECURITY DEFINER + EXECUTE grants)
SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.prosecdef AS is_security_definer,
  p.proconfig AS function_config,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute,
  has_function_privilege('public', p.oid, 'EXECUTE') AS public_can_execute
FROM pg_proc p
JOIN pg_namespace n
  ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname, arguments;

-- 6. Vista previa de las 5 filas anómalas en public.google_reviews
SELECT
  id,
  author_name,
  rating,
  left(COALESCE(comment, ''), 120) AS comment_preview,
  created_at
FROM public.google_reviews
WHERE lower(btrim(author_name)) IN (
  'ツツ',
  'pepa pig',
  'melisa lópez',
  'carlos molina',
  'jackelline lisseth molina villacorta'
)
ORDER BY created_at ASC;
