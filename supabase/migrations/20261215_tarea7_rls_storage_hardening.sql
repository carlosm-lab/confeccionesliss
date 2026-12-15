-- ==============================================================================
-- Migration: 20261215_tarea7_rls_storage_hardening.sql
-- Descripción: Remediación integral e idempotente de RLS, privilegios de tabla,
--              Storage (product-images) y RPCs para Confecciones Liss (Tarea 7).
-- Idempotencia: 100% re-ejecutable de forma segura en Supabase SQL Editor.
-- ==============================================================================

BEGIN;

-- ==============================================================================
-- 1. PRODUCTOS (Catálogo público: lectura solo activos; escritura solo admin)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.products') IS NULL THEN
    RAISE NOTICE '[hardening] public.products no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.products FROM PUBLIC, anon, authenticated;
  GRANT SELECT ON TABLE public.products TO anon, authenticated;
  GRANT INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'products'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.products', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "products_public_read"
      ON public.products
      FOR SELECT TO anon, authenticated
      USING (is_active = true);

    CREATE POLICY "products_admin_all"
      ON public.products
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 2. CATEGORÍAS (Catálogo público: lectura libre; escritura solo admin)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.categories') IS NULL THEN
    RAISE NOTICE '[hardening] public.categories no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.categories FROM PUBLIC, anon, authenticated;
  GRANT SELECT ON TABLE public.categories TO anon, authenticated;
  GRANT INSERT, UPDATE, DELETE ON TABLE public.categories TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'categories'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.categories', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "categories_public_read"
      ON public.categories
      FOR SELECT TO anon, authenticated
      USING (true);

    CREATE POLICY "categories_admin_all"
      ON public.categories
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 3. RESEÑAS DE GOOGLE (Lectura pública; gestión solo admin)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.google_reviews') IS NULL THEN
    RAISE NOTICE '[hardening] public.google_reviews no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.google_reviews ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.google_reviews FROM PUBLIC, anon, authenticated;
  GRANT SELECT ON TABLE public.google_reviews TO anon, authenticated;
  GRANT INSERT, UPDATE, DELETE ON TABLE public.google_reviews TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'google_reviews'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.google_reviews', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "google_reviews_public_read"
      ON public.google_reviews
      FOR SELECT TO anon, authenticated
      USING (true);

    CREATE POLICY "google_reviews_admin_all"
      ON public.google_reviews
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 4. RESEÑAS DE PRODUCTOS (Lectura pública; CRUD propio authenticated; admin ALL)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.product_reviews') IS NULL THEN
    RAISE NOTICE '[hardening] public.product_reviews no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.product_reviews FROM PUBLIC, anon, authenticated;
  GRANT SELECT ON TABLE public.product_reviews TO anon, authenticated;
  GRANT INSERT, UPDATE, DELETE ON TABLE public.product_reviews TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_reviews'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.product_reviews', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "product_reviews_public_read"
      ON public.product_reviews
      FOR SELECT TO anon, authenticated
      USING (true);

    CREATE POLICY "product_reviews_own_insert"
      ON public.product_reviews
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "product_reviews_own_update"
      ON public.product_reviews
      FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "product_reviews_own_delete"
      ON public.product_reviews
      FOR DELETE TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "product_reviews_admin_all"
      ON public.product_reviews
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 5. PERFILES (Cero anon; authenticated solo SELECT propio; sin auto-promoción)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE NOTICE '[hardening] public.profiles no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
  GRANT SELECT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "profiles_own_select"
      ON public.profiles
      FOR SELECT TO authenticated
      USING (auth.uid() = id);

    CREATE POLICY "profiles_admin_all"
      ON public.profiles
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 6. MENSAJES DE CONTACTO (anon: solo INSERT validado; admin: SELECT/UPDATE/DELETE)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.messages') IS NOT NULL THEN
    ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

    REVOKE ALL ON TABLE public.messages FROM PUBLIC, anon, authenticated;
    GRANT INSERT ON TABLE public.messages TO anon, authenticated;
    GRANT SELECT, UPDATE, DELETE ON TABLE public.messages TO authenticated;

    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'messages'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.messages', pol.policyname);
    END LOOP;

    EXECUTE $sql$
      CREATE POLICY "messages_public_insert"
        ON public.messages
        FOR INSERT TO anon, authenticated
        WITH CHECK (
          char_length(btrim(name)) BETWEEN 2 AND 100
          AND char_length(btrim(email)) BETWEEN 5 AND 254
          AND position('@' IN email) > 1
          AND char_length(btrim(subject)) BETWEEN 5 AND 200
          AND char_length(btrim(message)) BETWEEN 10 AND 2000
          AND (phone IS NULL OR char_length(btrim(phone)) <= 20)
          AND COALESCE(is_read, false) = false
        );

      CREATE POLICY "messages_admin_select"
        ON public.messages
        FOR SELECT TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

      CREATE POLICY "messages_admin_update"
        ON public.messages
        FOR UPDATE TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

      CREATE POLICY "messages_admin_delete"
        ON public.messages
        FOR DELETE TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
    $sql$;
  END IF;

  -- Si existiera una tabla heredada contact_messages, bloquear todo acceso anónimo/no-admin
  IF to_regclass('public.contact_messages') IS NOT NULL THEN
    ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

    REVOKE ALL ON TABLE public.contact_messages FROM PUBLIC, anon, authenticated;
    GRANT SELECT, UPDATE, DELETE ON TABLE public.contact_messages TO authenticated;

    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'contact_messages'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.contact_messages', pol.policyname);
    END LOOP;

    EXECUTE $sql$
      CREATE POLICY "contact_messages_admin_all"
        ON public.contact_messages
        FOR ALL TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
    $sql$;
  END IF;
END;
$$;

-- ==============================================================================
-- 7. EVENTOS Y ALERTAS DE SEGURIDAD (anon: INSERT estricto; admin: gestión)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.security_events') IS NOT NULL THEN
    ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

    -- Asegurar constraint actualizado de event_type
    ALTER TABLE public.security_events
      DROP CONSTRAINT IF EXISTS security_events_event_type_check;

    ALTER TABLE public.security_events
      ADD CONSTRAINT security_events_event_type_check
      CHECK (
        event_type IN (
          'csp_violation',
          'rate_limit_exceeded',
          'killswitch_activated',
          'killswitch_deactivated',
          'anomaly_detected',
          'contact_rate_limit_exceeded',
          'contact_message_sent',
          'admin_featured_product_toggle'
        )
      );

    REVOKE ALL ON TABLE public.security_events FROM PUBLIC, anon, authenticated;
    GRANT INSERT ON TABLE public.security_events TO anon, authenticated;
    REVOKE SELECT, UPDATE, DELETE ON TABLE public.security_events FROM PUBLIC, anon;
    GRANT SELECT, UPDATE, DELETE ON TABLE public.security_events TO authenticated;

    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'security_events'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.security_events', pol.policyname);
    END LOOP;

    EXECUTE $sql$
      CREATE POLICY "security_events_public_insert"
        ON public.security_events
        FOR INSERT TO anon, authenticated
        WITH CHECK (
          event_type IN (
            'csp_violation',
            'contact_rate_limit_exceeded',
            'contact_message_sent'
          )
          AND payload IS NOT NULL
        );

      CREATE POLICY "security_events_admin_insert"
        ON public.security_events
        FOR INSERT TO authenticated
        WITH CHECK (
          (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
          AND event_type IN (
            'admin_featured_product_toggle',
            'killswitch_activated',
            'killswitch_deactivated',
            'anomaly_detected',
            'rate_limit_exceeded',
            'csp_violation',
            'contact_rate_limit_exceeded',
            'contact_message_sent'
          )
          AND payload IS NOT NULL
        );

      CREATE POLICY "security_events_admin_select"
        ON public.security_events
        FOR SELECT TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

      CREATE POLICY "security_events_admin_update"
        ON public.security_events
        FOR UPDATE TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

      CREATE POLICY "security_events_admin_delete"
        ON public.security_events
        FOR DELETE TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
    $sql$;
  END IF;

  IF to_regclass('public.security_alerts') IS NOT NULL THEN
    ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

    REVOKE ALL ON TABLE public.security_alerts FROM PUBLIC, anon, authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.security_alerts TO authenticated;

    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'security_alerts'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.security_alerts', pol.policyname);
    END LOOP;

    EXECUTE $sql$
      CREATE POLICY "security_alerts_admin_all"
        ON public.security_alerts
        FOR ALL TO authenticated
        USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
    $sql$;
  END IF;
END;
$$;

-- ==============================================================================
-- 8. SITE_CONFIG (Sin lectura directa anon; solo get_killswitch_public() / admin)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.site_config') IS NULL THEN
    RAISE NOTICE '[hardening] public.site_config no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.site_config ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.site_config FROM PUBLIC, anon, authenticated;
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.site_config TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'site_config'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.site_config', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "site_config_admin_all"
      ON public.site_config
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 9. NOTIFICATIONS (Lectura pública in-app; escritura exclusiva admin)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.notifications') IS NULL THEN
    RAISE NOTICE '[hardening] public.notifications no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.notifications FROM PUBLIC, anon, authenticated;
  GRANT SELECT ON TABLE public.notifications TO anon, authenticated;
  GRANT INSERT, UPDATE, DELETE ON TABLE public.notifications TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notifications'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.notifications', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "notifications_public_read"
      ON public.notifications
      FOR SELECT TO anon, authenticated
      USING (true);

    CREATE POLICY "notifications_admin_write"
      ON public.notifications
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 10. USER_NOTIFICATION_READS (Cero anon; propio authenticated; admin SELECT)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.user_notification_reads') IS NULL THEN
    RAISE NOTICE '[hardening] public.user_notification_reads no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.user_notification_reads ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.user_notification_reads FROM PUBLIC, anon, authenticated;
  GRANT SELECT, INSERT, DELETE ON TABLE public.user_notification_reads TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_notification_reads'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_notification_reads', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "unr_own_read"
      ON public.user_notification_reads
      FOR SELECT TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "unr_own_insert"
      ON public.user_notification_reads
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "unr_own_delete"
      ON public.user_notification_reads
      FOR DELETE TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "unr_admin_read"
      ON public.user_notification_reads
      FOR SELECT TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 11. USER_FAVORITES (Cero anon; propio authenticated; admin SELECT StatDetailModal)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.user_favorites') IS NULL THEN
    RAISE NOTICE '[hardening] public.user_favorites no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.user_favorites FROM PUBLIC, anon, authenticated;
  GRANT SELECT, INSERT, DELETE ON TABLE public.user_favorites TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_favorites'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_favorites', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "user_favorites_own_select"
      ON public.user_favorites
      FOR SELECT TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "user_favorites_admin_select"
      ON public.user_favorites
      FOR SELECT TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);

    CREATE POLICY "user_favorites_own_insert"
      ON public.user_favorites
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "user_favorites_own_delete"
      ON public.user_favorites
      FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  $sql$;
END;
$$;

-- ==============================================================================
-- 12. USER_CARTS (Cero anon; CRUD propio authenticated)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.user_carts') IS NULL THEN
    RAISE NOTICE '[hardening] public.user_carts no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.user_carts ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.user_carts FROM PUBLIC, anon, authenticated;
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_carts TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_carts'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_carts', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "user_carts_own_all"
      ON public.user_carts
      FOR ALL TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "user_carts_admin_select"
      ON public.user_carts
      FOR SELECT TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 13. PUSH_SUBSCRIPTIONS (Anti-SSRF: allowlist Web Push en INSERT/UPDATE)
-- ==============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.push_subscriptions') IS NULL THEN
    RAISE NOTICE '[hardening] public.push_subscriptions no existe; omitiendo.';
    RETURN;
  END IF;

  ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

  REVOKE ALL ON TABLE public.push_subscriptions FROM PUBLIC, anon, authenticated;
  GRANT INSERT, DELETE ON TABLE public.push_subscriptions TO anon;
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.push_subscriptions TO authenticated;

  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'push_subscriptions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.push_subscriptions', pol.policyname);
  END LOOP;

  EXECUTE $sql$
    CREATE POLICY "push_sub_public_insert"
      ON public.push_subscriptions
      FOR INSERT TO anon, authenticated
      WITH CHECK (
        endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com|(web|[a-z0-9-]+)\.push\.apple\.com)(:443)?/.+'
        AND char_length(endpoint) BETWEEN 20 AND 2048
        AND char_length(p256dh) BETWEEN 10 AND 512
        AND char_length(auth) BETWEEN 10 AND 256
        AND (
          (auth.role() = 'anon' AND user_id IS NULL)
          OR (auth.role() = 'authenticated' AND (user_id IS NULL OR auth.uid() = user_id))
        )
      );

    CREATE POLICY "push_sub_own_select"
      ON public.push_subscriptions
      FOR SELECT TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "push_sub_own_update"
      ON public.push_subscriptions
      FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (
        auth.uid() = user_id
        AND endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com|(web|[a-z0-9-]+)\.push\.apple\.com)(:443)?/.+'
        AND char_length(endpoint) BETWEEN 20 AND 2048
        AND char_length(p256dh) BETWEEN 10 AND 512
        AND char_length(auth) BETWEEN 10 AND 256
      );

    CREATE POLICY "push_sub_authenticated_delete"
      ON public.push_subscriptions
      FOR DELETE TO authenticated
      USING (auth.uid() = user_id);

    CREATE POLICY "push_sub_anon_delete_by_endpoint"
      ON public.push_subscriptions
      FOR DELETE TO anon
      USING (
        user_id IS NULL
        AND endpoint = (current_setting('request.headers', true)::json ->> 'x-push-endpoint')
      );

    CREATE POLICY "push_sub_admin_all"
      ON public.push_subscriptions
      FOR ALL TO authenticated
      USING (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
      WITH CHECK (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text);
  $sql$;
END;
$$;

-- ==============================================================================
-- 14. STORAGE (bucket product-images: SELECT público; escritura exclusiva admin)
-- ==============================================================================
DO $$
DECLARE
  pol record;
  v_rls_enabled boolean := false;
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE '[hardening] storage.objects no existe; omitiendo.';
    RETURN;
  END IF;

  SELECT COALESCE(rowsecurity, false)
  INTO v_rls_enabled
  FROM pg_tables
  WHERE schemaname = 'storage' AND tablename = 'objects';

  IF NOT v_rls_enabled THEN
    BEGIN
      ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE '[hardening] Sin privilegio para ALTER TABLE storage.objects; continuando con políticas.';
    END;
  END IF;

  -- Eliminar políticas previas relacionadas a product-images o escrituras públicas permisivas
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (
        policyname ILIKE '%product%'
        OR COALESCE(qual, '') ILIKE '%product-images%'
        OR COALESCE(with_check, '') ILIKE '%product-images%'
        OR (
          cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
          AND ('anon' = ANY(roles) OR 'public' = ANY(roles))
        )
      )
  LOOP
    BEGIN
      EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE '[hardening] No se pudo eliminar política % en storage.objects.', pol.policyname;
    END;
  END LOOP;

  BEGIN
    EXECUTE $sql$
      CREATE POLICY "product_images_public_read"
        ON storage.objects
        FOR SELECT TO anon, authenticated
        USING (bucket_id = 'product-images');

      CREATE POLICY "product_images_admin_insert"
        ON storage.objects
        FOR INSERT TO authenticated
        WITH CHECK (
          bucket_id = 'product-images'
          AND (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        );

      CREATE POLICY "product_images_admin_update"
        ON storage.objects
        FOR UPDATE TO authenticated
        USING (
          bucket_id = 'product-images'
          AND (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        )
        WITH CHECK (
          bucket_id = 'product-images'
          AND (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        );

      CREATE POLICY "product_images_admin_delete"
        ON storage.objects
        FOR DELETE TO authenticated
        USING (
          bucket_id = 'product-images'
          AND (((auth.jwt() -> 'app_metadata'::text) ->> 'role'::text) = 'admin'::text)
        );
    $sql$;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE '[hardening] Sin privilegio para crear políticas en storage.objects.';
  END;

  IF to_regclass('storage.buckets') IS NOT NULL THEN
    BEGIN
      REVOKE INSERT, UPDATE, DELETE ON TABLE storage.buckets FROM PUBLIC, anon;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE '[hardening] Sin privilegio para REVOKE en storage.buckets.';
    END;
  END IF;
END;
$$;

-- ==============================================================================
-- 15. RPC generate_whatsapp_message (Validación estricta quantity > 0 y shipping_cost >= 0)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.generate_whatsapp_message(
  items jsonb,
  store_domain text DEFAULT ''::text,
  shipping_department text DEFAULT NULL::text,
  shipping_municipality text DEFAULT NULL::text,
  shipping_cost numeric DEFAULT 0,
  shipping_label text DEFAULT NULL::text,
  delivery_method text DEFAULT NULL::text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_item jsonb;
  v_product_id uuid;
  v_quantity int;
  v_size text;
  v_color text;
  v_note text;
  v_db_product record;
  v_unit_price numeric;
  v_item_total numeric;
  v_subtotal numeric := 0;
  v_total numeric := 0;
  v_lines text[] := ARRAY[]::text[];
  v_message text;
  v_item_count int := 0;
BEGIN
  IF items IS NULL OR jsonb_array_length(items) = 0 THEN
    RAISE EXCEPTION 'El carrito está vacío';
  END IF;

  IF shipping_cost IS NOT NULL AND shipping_cost < 0 THEN
    RAISE EXCEPTION 'El costo de envío no puede ser negativo';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(items)
  LOOP
    v_item_count := v_item_count + 1;
    v_product_id := (v_item->'product'->>'id')::uuid;
    v_quantity := COALESCE((v_item->>'quantity')::int, 1);

    IF v_quantity <= 0 THEN
      RAISE EXCEPTION 'La cantidad debe ser mayor a 0';
    END IF;

    v_size := COALESCE(v_item->'product'->>'selectedSize', NULL);
    v_color := COALESCE(v_item->>'color', NULL);
    v_note := COALESCE(v_item->>'note', NULL);

    -- Consultar producto activo en BD
    SELECT id, name, price, price_by_size, is_active
    INTO v_db_product
    FROM public.products
    WHERE id = v_product_id;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    IF NOT COALESCE(v_db_product.is_active, true) THEN
      CONTINUE;
    END IF;

    -- Obtener precio por talla si aplica, o fallback a precio global
    v_unit_price := v_db_product.price;
    IF v_size IS NOT NULL AND v_db_product.price_by_size IS NOT NULL THEN
      IF (v_db_product.price_by_size->>v_size) IS NOT NULL THEN
        v_unit_price := (v_db_product.price_by_size->>v_size)::numeric;
      END IF;
    END IF;

    IF v_unit_price IS NULL OR v_unit_price < 0 THEN
      v_unit_price := 0;
    END IF;

    v_item_total := v_unit_price * v_quantity;
    v_subtotal := v_subtotal + v_item_total;

    -- Formatear línea del producto
    v_lines := array_append(
      v_lines,
      format(
        '• %sx *%s* ($%s c/u)%s%s%s',
        v_quantity,
        v_db_product.name,
        trim(to_char(v_unit_price, 'FM999,990.00')),
        CASE WHEN v_size IS NOT NULL AND v_size <> '' THEN format(' - Talla: %s', v_size) ELSE '' END,
        CASE WHEN v_color IS NOT NULL AND v_color <> '' THEN format(' - Color: %s', v_color) ELSE '' END,
        CASE WHEN v_note IS NOT NULL AND v_note <> '' THEN format(' (Nota: %s)', v_note) ELSE '' END
      )
    );
  END LOOP;

  v_total := v_subtotal + COALESCE(shipping_cost, 0);

  -- Construir mensaje completo
  v_message := '🛒 *NUEVO PEDIDO — Confecciones Liss*' || E'\n\n' ||
               '*Productos:*' || E'\n' ||
               array_to_string(v_lines, E'\n') || E'\n\n' ||
               format('Subtotal: $%s', trim(to_char(v_subtotal, 'FM999,990.00')));

  -- Línea de costo de entrega adaptada al método seleccionado
  IF delivery_method = 'taller' THEN
    v_message := v_message || E'\n' ||
                 format('Entrega (Retiro en taller — San Miguel): $%s',
                   trim(to_char(COALESCE(shipping_cost, 0), 'FM999,990.00')));
  ELSIF delivery_method = 'punto_medio' THEN
    v_message := v_message || E'\n' ||
                 format('Entrega (Punto de entrega acordado — San Miguel): $%s',
                   trim(to_char(COALESCE(shipping_cost, 0), 'FM999,990.00')));
  ELSIF shipping_department IS NOT NULL AND shipping_department <> '' THEN
    v_message := v_message || E'\n' ||
                 format('Envío a domicilio (%s, %s): $%s',
                   COALESCE(shipping_municipality, ''),
                   shipping_department,
                   trim(to_char(COALESCE(shipping_cost, 0), 'FM999,990.00')));
  ELSIF shipping_label IS NOT NULL AND shipping_label <> '' THEN
    v_message := v_message || E'\n' ||
                 format('Envío (%s): $%s', shipping_label,
                   trim(to_char(COALESCE(shipping_cost, 0), 'FM999,990.00')));
  END IF;

  v_message := v_message || E'\n' ||
               format('*Total a pagar: $%s*', trim(to_char(v_total, 'FM999,990.00')));

  RETURN v_message;
END;
$function$;

REVOKE ALL ON FUNCTION public.generate_whatsapp_message(jsonb, text, text, text, numeric, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_whatsapp_message(jsonb, text, text, text, numeric, text, text) TO anon, authenticated;

-- ==============================================================================
-- 16. REVOCACIÓN DINÁMICA DE EXECUTE EN RPCs ADMINISTRATIVOS Y TRIGGERS
-- ==============================================================================
DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT
      n.nspname AS schema_name,
      p.proname AS func_name,
      pg_get_function_identity_arguments(p.oid) AS identity_args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY (
        ARRAY[
          'get_dashboard_data',
          'get_users_list',
          'admin_set_user_role',
          'admin_delete_user',
          'get_killswitch_state',
          'get_security_events',
          'toggle_killswitch',
          'check_max_featured_products'
        ]
      )
  LOOP
    EXECUTE format(
      'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon',
      fn.schema_name,
      fn.func_name,
      fn.identity_args
    );

    IF fn.func_name <> 'check_max_featured_products' THEN
      EXECUTE format(
        'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO authenticated',
        fn.schema_name,
        fn.func_name,
        fn.identity_args
      );
    END IF;
  END LOOP;

  -- Asegurar que get_killswitch_public siga disponible para proxy.ts (anon/authenticated)
  FOR fn IN
    SELECT
      n.nspname AS schema_name,
      p.proname AS func_name,
      pg_get_function_identity_arguments(p.oid) AS identity_args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'get_killswitch_public'
  LOOP
    EXECUTE format(
      'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC',
      fn.schema_name,
      fn.func_name,
      fn.identity_args
    );
    EXECUTE format(
      'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO anon, authenticated',
      fn.schema_name,
      fn.func_name,
      fn.identity_args
    );
  END LOOP;
END;
$$;

COMMIT;
