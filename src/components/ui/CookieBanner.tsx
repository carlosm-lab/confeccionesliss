"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icons/Icon";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
  OPEN_COOKIE_PREFERENCES_EVENT,
  hasConsentChoice,
  readCookieConsent,
  saveCookieConsent,
} from "@/lib/cookieConsent";

/**
 * CookieBanner - Banner granular de consentimiento de cookies y tecnologías de rastreo.
 * Mantiene bloqueo estricto por defecto de analítica y marketing hasta aceptación explícita.
 */
export function CookieBanner() {
  const headingId = useId();
  const analyticsLabelId = useId();
  const marketingLabelId = useId();

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [isReopened, setIsReopened] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const initialPrefs = readCookieConsent();

    let timer: ReturnType<typeof setTimeout> | undefined;

    // Retrasar el montaje inicial 4 segundos cuando el usuario aún no decide,
    // preservando LCP y CLS=0 en la carga inicial.
    if (!hasConsentChoice(initialPrefs)) {
      timer = setTimeout(() => {
        const latest = readCookieConsent();
        setAnalyticsEnabled(latest.analytics);
        setMarketingEnabled(latest.marketing);
        setMounted(true);
        if (!hasConsentChoice(latest)) {
          setIsReopened(false);
          setVisible(true);
        }
      }, 4000);
    }

    const handleOpenPreferences = () => {
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
      const latest = readCookieConsent();
      setAnalyticsEnabled(latest.analytics);
      setMarketingEnabled(latest.marketing);
      setIsReopened(hasConsentChoice(latest));
      setIsConfiguring(true);
      setMounted(true);
      setVisible(true);
    };

    const handleConsentUpdated = () => {
      const latest = readCookieConsent();
      setAnalyticsEnabled(latest.analytics);
      setMarketingEnabled(latest.marketing);
      if (hasConsentChoice(latest)) {
        setVisible(false);
        setIsConfiguring(false);
        setIsReopened(false);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === COOKIE_CONSENT_STORAGE_KEY) {
        handleConsentUpdated();
      }
    };

    window.addEventListener(
      OPEN_COOKIE_PREFERENCES_EVENT,
      handleOpenPreferences
    );
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentUpdated);
    window.addEventListener("storage", handleStorage);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(
        OPEN_COOKIE_PREFERENCES_EVENT,
        handleOpenPreferences
      );
      window.removeEventListener(
        COOKIE_CONSENT_UPDATED_EVENT,
        handleConsentUpdated
      );
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const handleAcceptAll = () => {
    saveCookieConsent({ analytics: true, marketing: true });
    setVisible(false);
    setIsConfiguring(false);
    setIsReopened(false);
  };

  const handleEssentialOnly = () => {
    saveCookieConsent({ analytics: false, marketing: false });
    setVisible(false);
    setIsConfiguring(false);
    setIsReopened(false);
  };

  const handleSavePreferences = () => {
    saveCookieConsent({
      analytics: analyticsEnabled,
      marketing: marketingEnabled,
    });
    setVisible(false);
    setIsConfiguring(false);
    setIsReopened(false);
  };

  const handleClose = () => {
    setVisible(false);
    setIsConfiguring(false);
    setIsReopened(false);
  };

  if (!mounted || !visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-labelledby={headingId}
      className="fixed right-4 bottom-20 left-4 z-[9999] md:right-6 md:bottom-6 md:left-auto md:max-w-lg"
    >
      <div className="border-primary/15 bg-background/95 shadow-ambient max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border p-5 backdrop-blur-md">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Icon
              name="cookie"
              size={22}
              className="text-secondary mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <h2
                id={headingId}
                className="text-primary font-serif text-base leading-snug font-bold"
              >
                Preferencias de cookies y privacidad
              </h2>
              <p className="text-on-surface-variant mt-0.5 font-sans text-xs">
                Tú decides qué tecnologías opcionales activar.
              </p>
            </div>
          </div>

          {isReopened && (
            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar"
              className="text-on-surface-variant hover:text-primary inline-flex shrink-0 items-center gap-1 rounded-md border border-transparent px-2 py-1 font-sans text-xs font-medium transition hover:border-slate-200 hover:bg-slate-100/70"
            >
              <Icon name="close" size={16} aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          )}
        </div>

        <p className="text-on-surface-variant mb-4 font-sans text-xs leading-relaxed sm:text-sm">
          Mantenemos cookies esenciales activas para el funcionamiento del
          carrito y tu sesión. Las tecnologías opcionales de analítica y
          experiencia (<strong>Google Analytics 4</strong>,{" "}
          <strong>Google Merchant / Reseñas</strong>) y de marketing y
          conversión (<strong>Meta Pixel</strong>) permanecen bloqueadas hasta
          tu aceptación explícita. Consulta nuestra{" "}
          <Link
            href="/legal/cookies"
            className="text-primary font-medium underline underline-offset-2 hover:opacity-80"
          >
            Política de cookies
          </Link>{" "}
          y{" "}
          <Link
            href="/legal/privacidad"
            className="text-primary font-medium underline underline-offset-2 hover:opacity-80"
          >
            Política de privacidad
          </Link>
          .
        </p>

        {isConfiguring && (
          <div className="mb-4 space-y-2.5 rounded-xl border border-slate-200/80 bg-white/80 p-3.5 dark:border-slate-700/60 dark:bg-slate-900/50">
            {/* Esenciales */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-2.5 dark:border-slate-700/50">
              <div className="min-w-0">
                <p className="text-primary font-sans text-xs font-semibold sm:text-sm">
                  Esenciales (siempre activas)
                </p>
                <p className="text-on-surface-variant mt-0.5 font-sans text-xs leading-snug">
                  Necesarias para el carrito, favoritos, preferencia visual y
                  autenticación segura.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                Activas
              </span>
            </div>

            {/* Analítica y experiencia */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-2.5 dark:border-slate-700/50">
              <div className="min-w-0">
                <span
                  id={analyticsLabelId}
                  className="text-primary block font-sans text-xs font-semibold sm:text-sm"
                >
                  Analítica y experiencia
                </span>
                <p className="text-on-surface-variant mt-0.5 font-sans text-xs leading-snug">
                  Google Analytics 4, Google Merchant Widget y encuesta opcional
                  de Reseñas de Clientes en Google.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={analyticsEnabled}
                aria-labelledby={analyticsLabelId}
                onClick={() => setAnalyticsEnabled((prev) => !prev)}
                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-[#143067] focus-visible:ring-offset-2 focus-visible:outline-none ${
                  analyticsEnabled
                    ? "bg-[#143067]"
                    : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    analyticsEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {/* Marketing y conversión */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span
                  id={marketingLabelId}
                  className="text-primary block font-sans text-xs font-semibold sm:text-sm"
                >
                  Marketing y conversión
                </span>
                <p className="text-on-surface-variant mt-0.5 font-sans text-xs leading-snug">
                  Meta Pixel para medición de campañas y conversiones
                  publicitarias.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={marketingEnabled}
                aria-labelledby={marketingLabelId}
                onClick={() => setMarketingEnabled((prev) => !prev)}
                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-[#143067] focus-visible:ring-offset-2 focus-visible:outline-none ${
                  marketingEnabled
                    ? "bg-[#143067]"
                    : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    marketingEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <button
            type="button"
            onClick={handleEssentialOnly}
            className="border-outline text-primary flex h-10 items-center justify-center rounded-md border bg-white px-4 font-sans text-xs font-medium transition hover:bg-gray-50 active:scale-[0.97] sm:text-sm"
          >
            Solo esenciales
          </button>

          {!isConfiguring ? (
            <button
              type="button"
              onClick={() => setIsConfiguring(true)}
              className="border-outline text-primary flex h-10 items-center justify-center rounded-md border bg-slate-50 px-4 font-sans text-xs font-medium transition hover:bg-slate-100 active:scale-[0.97] sm:text-sm"
            >
              Configurar
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSavePreferences}
              className="border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 flex h-10 items-center justify-center rounded-md border px-4 font-sans text-xs font-semibold transition active:scale-[0.97] sm:text-sm"
            >
              Guardar preferencias
            </button>
          )}

          <button
            type="button"
            onClick={handleAcceptAll}
            className="btn-gradient flex h-10 items-center justify-center rounded-md px-5 font-sans text-xs font-semibold text-white transition hover:opacity-90 active:scale-[0.97] sm:text-sm"
          >
            Aceptar todo
          </button>
        </div>
      </div>
    </div>
  );
}
