-- ==============================================================================
-- Welcome Email Tracking (Idempotente) — Confecciones Liss
-- ==============================================================================
-- Registra el envío único del correo de bienvenida para nuevos usuarios
-- registrados vía Supabase Auth (/auth/callback), evitando reenvíos en
-- futuros inicios de sesión y protegiendo la columna contra escritura directa.
-- ==============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS welcome_email_sent_at timestamptz;

-- Marcar cuentas ya existentes antes de esta migración para no enviarles
-- correo de bienvenida retroactivo al volver a iniciar sesión.
UPDATE public.profiles
SET welcome_email_sent_at = now()
WHERE welcome_email_sent_at IS NULL;

CREATE OR REPLACE FUNCTION public.claim_welcome_email()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  claimed_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.profiles
  SET welcome_email_sent_at = now()
  WHERE id = auth.uid()
    AND welcome_email_sent_at IS NULL
  RETURNING id INTO claimed_id;

  RETURN claimed_id IS NOT NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_welcome_email()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.profiles
  SET welcome_email_sent_at = NULL
  WHERE id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.claim_welcome_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_welcome_email() TO authenticated;

REVOKE ALL ON FUNCTION public.release_welcome_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.release_welcome_email() TO authenticated;
