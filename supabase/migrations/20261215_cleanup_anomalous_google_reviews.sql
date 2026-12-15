-- ==============================================================================
-- Migration (Opcional): 20261215_cleanup_anomalous_google_reviews.sql
-- Descripción: Limpieza opcional e idempotente de las 5 filas anómalas
--              detectadas en public.google_reviews durante la Tarea 5.
--              Ejecutar manualmente en Supabase SQL Editor si se desea depurar
--              la tabla conservando únicamente las reseñas legítimas.
-- ==============================================================================

BEGIN;

DO $$
DECLARE
  v_before_count integer := 0;
  v_deleted_count integer := 0;
BEGIN
  IF to_regclass('public.google_reviews') IS NULL THEN
    RAISE NOTICE '[google_reviews cleanup] Tabla public.google_reviews no existe; omitiendo.';
    RETURN;
  END IF;

  SELECT COUNT(*)
  INTO v_before_count
  FROM public.google_reviews
  WHERE lower(btrim(author_name)) IN (
    'ツツ',
    'pepa pig',
    'melisa lópez',
    'carlos molina',
    'jackelline lisseth molina villacorta'
  );

  DELETE FROM public.google_reviews
  WHERE lower(btrim(author_name)) IN (
    'ツツ',
    'pepa pig',
    'melisa lópez',
    'carlos molina',
    'jackelline lisseth molina villacorta'
  );

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

  RAISE NOTICE '[google_reviews cleanup] Filas anómalas detectadas: %, eliminadas: %.',
    v_before_count, v_deleted_count;
END;
$$;

COMMIT;
