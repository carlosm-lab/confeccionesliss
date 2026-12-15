"use client";

import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/ui/icons/Icon";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
  COOKIE_CONSENT_VERSION,
  CookieConsentPreferences,
  ConsentStatus,
  readCookieConsent,
  revokeCookieConsent,
  saveCookieConsent,
} from "@/lib/cookieConsent";

const INITIAL_PREFS: CookieConsentPreferences = {
  version: COOKIE_CONSENT_VERSION,
  status: "unset",
  essential: true,
  analytics: false,
  marketing: false,
  updatedAt: null,
};

const STATUS_META: Record<
  ConsentStatus,
  { label: string; badgeClass: string }
> = {
  unset: {
    label: "Pendiente de decisión",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  accepted: {
    label: "Todas aceptadas",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  declined: {
    label: "Solo esenciales (no esenciales bloqueadas)",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
  custom: {
    label: "Configuración personalizada",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-800",
  },
};

function formatUpdatedAt(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("es-SV", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function CookiePreferencesPanel() {
  const analyticsLabelId = useId();
  const marketingLabelId = useId();

  const [prefs, setPrefs] = useState<CookieConsentPreferences>(INITIAL_PREFS);
  const [analyticsDraft, setAnalyticsDraft] = useState(false);
  const [marketingDraft, setMarketingDraft] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const syncFromStorage = () => {
      const current = readCookieConsent();
      setPrefs(current);
      setAnalyticsDraft(current.analytics);
      setMarketingDraft(current.marketing);
    };

    syncFromStorage();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === COOKIE_CONSENT_STORAGE_KEY) {
        syncFromStorage();
      }
    };

    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncFromStorage);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const handleAcceptAll = () => {
    const next = saveCookieConsent({ analytics: true, marketing: true });
    setPrefs(next);
    setAnalyticsDraft(next.analytics);
    setMarketingDraft(next.marketing);
    setFeedback(
      "Preferencias guardadas: se activaron analítica y experiencia, y marketing y conversión."
    );
  };

  const handleSaveCustom = () => {
    const next = saveCookieConsent({
      analytics: analyticsDraft,
      marketing: marketingDraft,
    });
    setPrefs(next);
    setAnalyticsDraft(next.analytics);
    setMarketingDraft(next.marketing);
    setFeedback(
      next.status === "accepted"
        ? "Preferencias guardadas: todas las categorías opcionales quedaron activas."
        : next.status === "declined"
          ? "Preferencias guardadas: solo permanecen activas las cookies esenciales."
          : "Preferencias personalizadas guardadas correctamente."
    );
  };

  const handleRevoke = () => {
    const next = revokeCookieConsent();
    setPrefs(next);
    setAnalyticsDraft(false);
    setMarketingDraft(false);
    setFeedback(
      "Consentimiento revocado: las cookies y scripts no esenciales fueron desactivados y limpiados."
    );
  };

  const statusMeta = STATUS_META[prefs.status];
  const formattedDate = formatUpdatedAt(prefs.updatedAt);

  return (
    <section
      aria-label="Panel de gestión de preferencias de cookies"
      className="my-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 font-sans text-slate-800 shadow-xs sm:p-6"
      style={{ fontFamily: "'Inter', var(--font-sans), sans-serif" }}
    >
      <div className="mb-4 flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Icon
            name="cookie"
            size={20}
            className="mt-0.5 shrink-0 text-[#143067]"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Centro de preferencias de cookies
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Administra o revoca en cualquier momento tu consentimiento sobre
              tecnologías opcionales en este navegador.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
          {formattedDate && (
            <span className="text-[11px] text-slate-500">
              Última actualización: {formattedDate}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {/* Esenciales */}
        <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              Esenciales (siempre activas)
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Almacenamiento funcional para carrito de compras, favoritos, modo
              visual y sesión autenticada. No requieren consentimiento previo.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            Activas
          </span>
        </div>

        {/* Analítica y experiencia */}
        <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="min-w-0">
            <span
              id={analyticsLabelId}
              className="block text-sm font-semibold text-slate-900"
            >
              Analítica y experiencia (Google Analytics 4, Google Merchant
              Widget, Encuesta de Reseñas)
            </span>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Permite medir visitas agregadas, mostrar la insignia de tienda y
              habilitar la encuesta opcional de satisfacción tras confirmar un
              pedido.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={analyticsDraft}
            aria-labelledby={analyticsLabelId}
            onClick={() => {
              setAnalyticsDraft((prev) => !prev);
              setFeedback(null);
            }}
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-[#143067] focus-visible:ring-offset-2 focus-visible:outline-none ${
              analyticsDraft ? "bg-[#143067]" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                analyticsDraft ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Marketing y conversión */}
        <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="min-w-0">
            <span
              id={marketingLabelId}
              className="block text-sm font-semibold text-slate-900"
            >
              Marketing y conversión (Meta Pixel)
            </span>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Permite medir conversiones y efectividad de campañas en
              plataformas de Meta. Permanece bloqueado salvo aceptación
              explícita.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={marketingDraft}
            aria-labelledby={marketingLabelId}
            onClick={() => {
              setMarketingDraft((prev) => !prev);
              setFeedback(null);
            }}
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-[#143067] focus-visible:ring-offset-2 focus-visible:outline-none ${
              marketingDraft ? "bg-[#143067]" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                marketingDraft ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
        >
          <Icon
            name="check_circle"
            size={16}
            className="shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{feedback}</span>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={handleRevoke}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] sm:text-sm"
        >
          Revocar y usar solo esenciales
        </button>

        <button
          type="button"
          onClick={handleSaveCustom}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-[#143067]/35 bg-[#143067]/5 px-4 text-xs font-semibold text-[#143067] transition hover:bg-[#143067]/10 active:scale-[0.98] sm:text-sm"
        >
          Guardar preferencias
        </button>

        <button
          type="button"
          onClick={handleAcceptAll}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#143067] px-5 text-xs font-semibold text-white transition hover:bg-[#0f2550] active:scale-[0.98] sm:text-sm"
        >
          Aceptar todo
        </button>
      </div>
    </section>
  );
}
