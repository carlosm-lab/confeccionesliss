"use client";

import { Icon } from "@/components/ui/icons/Icon";
import { useEffect, useRef, useState } from "react";
import { sendContactMessage } from "@/actions/contact";
import { clientEnv } from "@/lib/clientEnv";
import { cn } from "@/lib/utils";

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TURNSTILE_EXECUTE_TIMEOUT_MS = 10000;
const TURNSTILE_ERROR_MESSAGE =
  "No pudimos completar la verificación anti-spam. Recarga la página o contáctanos por WhatsApp.";

interface TurnstileRenderOptions {
  sitekey: string;
  size?: "normal" | "compact" | "invisible";
  execution?: "render" | "execute";
  appearance?: "always" | "execute" | "interaction-only";
  callback?: (token: string) => void;
  "error-callback"?: (errorCode?: string) => void;
  "expired-callback"?: () => void;
}

interface TurnstileApi {
  render: (
    container: string | HTMLElement,
    options: TurnstileRenderOptions
  ) => string;
  execute: (containerOrId?: string | HTMLElement) => void;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

type FieldErrors = Partial<
  Record<"nombre" | "email" | "telefono" | "asunto" | "mensaje", string>
>;

type FormState = "idle" | "loading" | "success" | "error";

interface PendingTurnstileRequest {
  resolve: (token: string) => void;
  reject: (err: Error) => void;
  timeoutId: ReturnType<typeof setTimeout>;
}

const FIELDS = [
  {
    id: "nombre",
    label: "Nombre completo",
    type: "text",
    placeholder: "Ej. María García",
    required: true,
    autoComplete: "name",
  },
  {
    id: "email",
    label: "Correo electrónico",
    type: "email",
    placeholder: "tu@correo.com",
    required: true,
    autoComplete: "email",
  },
  {
    id: "telefono",
    label: "Teléfono (opcional)",
    type: "tel",
    placeholder: "7000-0000",
    required: false,
    autoComplete: "tel",
  },
  {
    id: "asunto",
    label: "Asunto",
    type: "text",
    placeholder: "¿En qué podemos ayudarte?",
    required: true,
    autoComplete: "off",
  },
] as const;

export function ContactForm() {
  const [state, setState] = useState<FormState>("idle");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const scriptFailedRef = useRef(false);
  const pendingRequestRef = useRef<PendingTurnstileRequest | null>(null);
  const widgetReadyResolversRef = useRef<Array<(ready: boolean) => void>>([]);

  const siteKey = clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

  useEffect(() => {
    if (!siteKey) return;

    let cancelled = false;
    scriptFailedRef.current = false;

    const notifyReadyWaiters = (ready: boolean) => {
      const waiters = widgetReadyResolversRef.current.splice(0);
      for (const resolve of waiters) {
        resolve(ready);
      }
    };

    const rejectPending = (message: string) => {
      const pending = pendingRequestRef.current;
      if (pending) {
        clearTimeout(pending.timeoutId);
        pendingRequestRef.current = null;
        pending.reject(new Error(message));
      }
    };

    const renderWidget = () => {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile) {
        return;
      }
      if (widgetIdRef.current !== null) {
        notifyReadyWaiters(true);
        return;
      }

      try {
        widgetIdRef.current = window.turnstile.render(
          turnstileContainerRef.current,
          {
            sitekey: siteKey,
            size: "invisible",
            execution: "execute",
            appearance: "execute",
            callback: (token: string) => {
              const pending = pendingRequestRef.current;
              if (pending) {
                clearTimeout(pending.timeoutId);
                pendingRequestRef.current = null;
                pending.resolve(token);
              }
            },
            "error-callback": () => {
              rejectPending("turnstile_error");
            },
            "expired-callback": () => {
              rejectPending("turnstile_expired");
              if (widgetIdRef.current !== null) {
                try {
                  window.turnstile?.reset(widgetIdRef.current);
                } catch {}
              }
            },
          }
        );
        notifyReadyWaiters(true);
      } catch {
        scriptFailedRef.current = true;
        notifyReadyWaiters(false);
      }
    };

    const handleScriptLoad = () => {
      renderWidget();
    };

    const handleScriptError = () => {
      scriptFailedRef.current = true;
      notifyReadyWaiters(false);
      rejectPending("turnstile_script_load_failed");
    };

    let createdScript: HTMLScriptElement | null = null;
    let existingScript: HTMLScriptElement | null = null;

    if (window.turnstile) {
      renderWidget();
    } else {
      existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
      );

      if (existingScript) {
        existingScript.addEventListener("load", handleScriptLoad);
        existingScript.addEventListener("error", handleScriptError);
      } else {
        createdScript = document.createElement("script");
        createdScript.src = TURNSTILE_SCRIPT_SRC;
        createdScript.async = true;
        createdScript.defer = true;
        createdScript.addEventListener("load", handleScriptLoad);
        createdScript.addEventListener("error", handleScriptError);
        document.head.appendChild(createdScript);
      }
    }

    return () => {
      cancelled = true;
      notifyReadyWaiters(false);
      rejectPending("turnstile_unmounted");

      const targetScript = createdScript ?? existingScript;
      if (targetScript) {
        targetScript.removeEventListener("load", handleScriptLoad);
        targetScript.removeEventListener("error", handleScriptError);
      }

      if (widgetIdRef.current !== null && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
      }
      widgetIdRef.current = null;
    };
  }, [siteKey]);

  const waitForTurnstileReady = (): Promise<boolean> => {
    if (widgetIdRef.current !== null && window.turnstile) {
      return Promise.resolve(true);
    }
    if (scriptFailedRef.current) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        widgetReadyResolversRef.current =
          widgetReadyResolversRef.current.filter((fn) => fn !== onReady);
        resolve(widgetIdRef.current !== null && !!window.turnstile);
      }, 5000);

      const onReady = (ready: boolean) => {
        clearTimeout(timer);
        resolve(ready);
      };

      widgetReadyResolversRef.current.push(onReady);
    });
  };

  const executeTurnstile = async (): Promise<string> => {
    const ready = await waitForTurnstileReady();
    if (!ready || !window.turnstile || widgetIdRef.current === null) {
      throw new Error("turnstile_not_ready");
    }

    const widgetId = widgetIdRef.current;

    if (pendingRequestRef.current) {
      clearTimeout(pendingRequestRef.current.timeoutId);
      pendingRequestRef.current.reject(new Error("turnstile_superseded"));
      pendingRequestRef.current = null;
    }

    return new Promise<string>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        if (pendingRequestRef.current?.timeoutId === timeoutId) {
          pendingRequestRef.current = null;
        }
        try {
          window.turnstile?.reset(widgetId);
        } catch {}
        reject(new Error("turnstile_timeout"));
      }, TURNSTILE_EXECUTE_TIMEOUT_MS);

      pendingRequestRef.current = { resolve, reject, timeoutId };

      try {
        window.turnstile?.execute(widgetId);
      } catch {
        clearTimeout(timeoutId);
        if (pendingRequestRef.current?.timeoutId === timeoutId) {
          pendingRequestRef.current = null;
        }
        reject(new Error("turnstile_execute_failed"));
      }
    });
  };

  const resetTurnstileWidget = () => {
    if (siteKey && widgetIdRef.current !== null && window.turnstile?.reset) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {}
    }
  };

  const inputBase =
    "w-full rounded-xl border bg-white px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 outline-none transition-all focus:ring-2 focus:ring-primary/30 focus:border-primary/60 disabled:opacity-50";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("loading");
    setFieldErrors({});
    setServerError(null);

    const fd = new FormData(e.currentTarget);
    const raw = {
      nombre: (fd.get("nombre") as string) ?? "",
      email: (fd.get("email") as string) ?? "",
      telefono: (fd.get("telefono") as string) ?? "",
      asunto: (fd.get("asunto") as string) ?? "",
      mensaje: (fd.get("mensaje") as string) ?? "",
    };

    // 1. Client-side validation first
    const { contactSchema } = await import("@/schemas/contactSchema");
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      const errs: FieldErrors = {};
      for (const [k, v] of Object.entries(parsed.error.flatten().fieldErrors)) {
        (errs as Record<string, string>)[k] = v?.[0] ?? "";
      }
      setFieldErrors(errs);
      setState("idle");
      return;
    }

    // 2. Invisible Cloudflare Turnstile token (when configured)
    let turnstileToken: string | undefined;
    if (siteKey) {
      try {
        turnstileToken = await executeTurnstile();
      } catch {
        resetTurnstileWidget();
        setState("error");
        setServerError(TURNSTILE_ERROR_MESSAGE);
        return;
      }
    }

    // 3. Server action
    try {
      const result = await sendContactMessage({
        ...parsed.data,
        ...(turnstileToken ? { turnstileToken } : {}),
      });

      if (result.success) {
        setState("success");
        formRef.current?.reset();
      } else {
        setState("error");
        setServerError(result.error);
        if ("fieldErrors" in result && result.fieldErrors) {
          setFieldErrors(result.fieldErrors as FieldErrors);
        }
      }
    } catch {
      setState("error");
      setServerError("No pudimos enviar tu mensaje. Inténtalo de nuevo.");
    } finally {
      resetTurnstileWidget();
    }
  };

  return (
    <>
      {state === "success" ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-green-100 bg-green-50 px-6 py-12 text-center">
          <Icon
            name="check_circle"
            size={48}
            fill
            className="text-green-500"
            aria-hidden="true"
          />
          <div>
            <p className="font-serif text-xl font-bold text-gray-800">
              ¡Mensaje enviado!
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Nos pondremos en contacto contigo pronto.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setServerError(null);
              setFieldErrors({});
              setState("idle");
            }}
            className="text-primary mt-2 text-sm font-medium underline-offset-2 hover:underline"
          >
            Enviar otro mensaje
          </button>
        </div>
      ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          data-webmcp-tool="contact_support"
          data-webmcp-name="Formulario de Contacto"
          data-webmcp-description="Formulario para enviar consultas directas sobre uniformes y servicios de confección"
          className="space-y-4"
        >
          {/* Text fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <div
                key={field.id}
                className={field.id === "asunto" ? "sm:col-span-2" : ""}
              >
                <label
                  htmlFor={field.id}
                  className="mb-1.5 block text-xs font-semibold text-gray-700"
                >
                  {field.label}
                  {field.required && (
                    <span className="ml-0.5 text-red-500" aria-hidden="true">
                      *
                    </span>
                  )}
                </label>
                <input
                  id={field.id}
                  name={field.id}
                  type={field.type}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  required={field.required}
                  disabled={state === "loading"}
                  aria-invalid={!!fieldErrors[field.id]}
                  aria-describedby={
                    fieldErrors[field.id] ? `${field.id}-error` : undefined
                  }
                  className={cn(
                    inputBase,
                    fieldErrors[field.id]
                      ? "border-red-300 focus:border-red-400 focus:ring-red-200"
                      : "border-gray-200"
                  )}
                />
                {fieldErrors[field.id] && (
                  <p
                    id={`${field.id}-error`}
                    role="alert"
                    className="mt-1 text-xs text-red-500"
                  >
                    {fieldErrors[field.id]}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Textarea */}
          <div>
            <label
              htmlFor="mensaje"
              className="mb-1.5 block text-xs font-semibold text-gray-700"
            >
              Mensaje
              <span className="ml-0.5 text-red-500" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              id="mensaje"
              name="mensaje"
              rows={5}
              placeholder="Cuéntanos sobre tu pedido, material, tallas, cantidad..."
              required
              disabled={state === "loading"}
              aria-invalid={!!fieldErrors.mensaje}
              aria-describedby={
                fieldErrors.mensaje ? "mensaje-error" : undefined
              }
              className={cn(
                inputBase,
                "resize-none",
                fieldErrors.mensaje
                  ? "border-red-300 focus:border-red-400 focus:ring-red-200"
                  : "border-gray-200"
              )}
            />
            {fieldErrors.mensaje && (
              <p
                id="mensaje-error"
                role="alert"
                className="mt-1 text-xs text-red-500"
              >
                {fieldErrors.mensaje}
              </p>
            )}
          </div>

          {/* Server error */}
          {state === "error" && serverError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <Icon
                name="error"
                size={16}
                className="text-base"
                aria-hidden="true"
              />
              {serverError}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={state === "loading"}
            className="btn-gradient flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {state === "loading" ? (
              <>
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden="true"
                />
                Enviando...
              </>
            ) : (
              <>
                <Icon name="send" size={18} aria-hidden="true" />
                Enviar mensaje
              </>
            )}
          </button>
        </form>
      )}

      {/* Persistent invisible Turnstile mount outside success branch */}
      <div
        ref={turnstileContainerRef}
        className="h-0 overflow-hidden"
        aria-hidden="true"
      />
    </>
  );
}
