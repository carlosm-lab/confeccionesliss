"use client";
// ──────────────────────────────────────────────────────────────
// CONTEXTO DE AUTENTICACIÓN
// ──────────────────────────────────────────────────────────────
import {
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
  ReactNode,
} from "react";
import type {
  User,
  Session,
  AuthChangeEvent,
  AuthError,
} from "@supabase/supabase-js";
import { clientEnv } from "@/lib/clientEnv";
import { logger } from "@/lib/logger";
import {
  AuthContext,
  type AuthContextValue,
  type Profile,
} from "@/providers/deferredContextBridge";

// Estado por defecto para cuando AuthProvider aún no se ha montado
// (durante la ventana de DeferredProviders antes del primer frame)
const AUTH_GUEST_DEFAULT: AuthContextValue = {
  user: null,
  session: null,
  profile: null,
  isAdmin: false,
  loading: false,
  signInWithGoogle: async () => {},
  signOut: async () => {},
  authModalContext: null,
  showAuthModal: () => {},
  hideAuthModal: () => {},
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  // Null-safe: cuando DeferredProviders no ha montado AuthProvider aún,
  // devolvemos el estado guest en lugar de lanzar un error.
  return ctx ?? AUTH_GUEST_DEFAULT;
};

// Legacy auth cache keys to purge proactively (never read or write auth state in sessionStorage)
const LEGACY_AUTH_CACHE_KEYS = [
  "liss_profile",
  "liss_user",
  "liss_auth_cache_time",
] as const;

const clearLegacyAuthCache = () => {
  try {
    for (const key of LEGACY_AUTH_CACHE_KEYS) {
      sessionStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [profileLoading, setProfileLoading] = useState<boolean>(true);

  const currentUserIdRef = useRef<string | null>(null);

  // ── Auth Modal ──────────────────────────────────────────────────
  const [authModalContext, setAuthModalContext] = useState<string | null>(null);

  const showAuthModal = useCallback((context = "generic") => {
    setAuthModalContext(context);
  }, []);

  const hideAuthModal = useCallback(() => {
    setAuthModalContext(null);
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    if (!userId) {
      setProfile(null);
      setIsAdmin(false);
      setProfileLoading(false);
      return;
    }

    currentUserIdRef.current = userId;
    setProfileLoading(true);

    try {
      const { getSupabaseClient } = await import("@/lib/supabaseClient");
      const supabase = getSupabaseClient();

      // Verificar identidad y rol exclusivamente desde el servidor Auth (getUser + app_metadata)
      const {
        data: { user: verifiedUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (currentUserIdRef.current !== userId) return;

      if (authError || !verifiedUser || verifiedUser.id !== userId) {
        setProfile(null);
        setIsAdmin(false);
        return;
      }

      const adminStatus = verifiedUser.app_metadata?.role === "admin";
      setIsAdmin(adminStatus);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, role, email")
          .eq("id", userId)
          .single();

        if (currentUserIdRef.current !== userId) return;

        if (error || !data) {
          if (error && error.code !== "PGRST116") {
            logger.warn("Profile DB fetch failed:", error.code);
          }
          // Nunca mutar isAdmin si la consulta a profiles falla o retorna null
          setProfile(null);
          return;
        }

        // profiles.role jamás debe sobrescribir isAdmin ni otorgar privilegios admin
        setProfile({
          id: data.id,
          email: data.email ?? verifiedUser.email,
          role: adminStatus ? "admin" : "user",
        });
      } catch (profileErr) {
        if (currentUserIdRef.current !== userId) return;
        logger.warn("Profile DB fetch threw:", profileErr);
        // Nunca mutar isAdmin si falla la consulta a profiles
        setProfile(null);
      }
    } catch (err) {
      if (currentUserIdRef.current !== userId) return;
      logger.error("Exception verifying user during profile fetch:", err);
      setProfile(null);
    } finally {
      if (currentUserIdRef.current === userId) {
        setProfileLoading(false);
      }
    }
  }, []);

  // Effect 1: Inicializar sesión verificada con getUser() + escuchar cambios
  useEffect(() => {
    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;
    let verifyTimer: ReturnType<typeof setTimeout> | null = null;
    let verifySeq = 0;

    const resetUnauthenticatedState = () => {
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setProfileLoading(false);
      clearLegacyAuthCache();
    };

    const initSession = async () => {
      clearLegacyAuthCache();

      try {
        const { getSupabaseClient } = await import("@/lib/supabaseClient");
        const supabase = getSupabaseClient();

        const {
          data: { user: verifiedUser },
          error,
        } = await supabase.auth.getUser();

        if (error) {
          const lowerMsg = error.message?.toLowerCase() ?? "";
          const isMissingSession =
            error.name === "AuthSessionMissingError" ||
            lowerMsg.includes("auth session missing");

          if (!isMissingSession) {
            const status = (error as AuthError & { status?: number }).status;
            const isInvalidToken =
              lowerMsg.includes("refresh token") ||
              lowerMsg.includes("invalid") ||
              lowerMsg.includes("jwt") ||
              status === 400 ||
              status === 401;

            if (isInvalidToken) {
              logger.warn(
                "Stale refresh token detected — clearing session silently."
              );
              await supabase.auth.signOut({ scope: "local" });
            } else {
              logger.error("Error verifying initial user:", error);
            }
          }

          if (mounted) {
            resetUnauthenticatedState();
          }
        } else if (mounted) {
          if (verifiedUser) {
            setSession(null);
            setUser(verifiedUser);
            setIsAdmin(verifiedUser.app_metadata?.role === "admin");
          } else {
            resetUnauthenticatedState();
          }
        }

        if (!mounted) return;

        // Suscribirse a cambios y verificar siempre con getUser() antes de elevar estado.
        // El callback debe ser estrictamente síncrono (sin async/await directo) para no
        // provocar deadlock con el Web Lock interno (navigator.locks) de Supabase GoTrue.
        const {
          data: { subscription: sub },
        } = supabase.auth.onAuthStateChange(
          (event: AuthChangeEvent, currentSession: Session | null) => {
            if (!mounted) return;

            if (event === "SIGNED_OUT" || !currentSession) {
              if (verifyTimer) {
                clearTimeout(verifyTimer);
                verifyTimer = null;
              }
              verifySeq += 1;
              resetUnauthenticatedState();
              setLoading(false);
              return;
            }

            if (event === "INITIAL_SESSION") {
              setSession(currentSession);
              return;
            }

            if (
              event === "SIGNED_IN" ||
              event === "TOKEN_REFRESHED" ||
              event === "USER_UPDATED" ||
              event === "MFA_CHALLENGE_VERIFIED" ||
              currentSession
            ) {
              if (verifyTimer) {
                clearTimeout(verifyTimer);
              }
              const seq = ++verifySeq;
              verifyTimer = setTimeout(() => {
                verifyTimer = null;
                void (async () => {
                  try {
                    const {
                      data: { user: verifiedSessionUser },
                      error: verifyError,
                    } = await supabase.auth.getUser();

                    if (!mounted || seq !== verifySeq) return;

                    if (verifyError || !verifiedSessionUser) {
                      resetUnauthenticatedState();
                      setLoading(false);
                      return;
                    }

                    setSession(currentSession);
                    setUser(verifiedSessionUser);
                    setIsAdmin(
                      verifiedSessionUser.app_metadata?.role === "admin"
                    );
                    setLoading(false);
                  } catch {
                    if (!mounted || seq !== verifySeq) return;
                    resetUnauthenticatedState();
                    setLoading(false);
                  }
                })();
              }, 0);
            }
          }
        );
        subscription = sub;
      } catch (err) {
        const msg = (err as Error)?.message ?? "";
        const isTokenError =
          msg.toLowerCase().includes("refresh token") ||
          msg.toLowerCase().includes("invalid");

        if (isTokenError) {
          logger.warn(
            "Caught stale refresh token exception — signing out locally."
          );
          try {
            const { getSupabaseClient } = await import("@/lib/supabaseClient");
            const supabase = getSupabaseClient();
            await supabase.auth.signOut({ scope: "local" });
          } catch {
            /* ignore */
          }
          if (mounted) {
            resetUnauthenticatedState();
          }
        } else {
          logger.error("Error verifying initial user:", err);
          if (mounted) {
            resetUnauthenticatedState();
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initSession();

    return () => {
      mounted = false;
      verifySeq += 1;
      if (verifyTimer) {
        clearTimeout(verifyTimer);
        verifyTimer = null;
      }
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  // Effect 2: Fetch perfil reactivo al cambio de user
  // user?.id como dep: solo re-corre cuando el ID cambia (login/logout),
  // no en cada refresco de token (que cambia el objeto user pero no el ID).
  useEffect(() => {
    if (user?.id) {
      fetchProfile(user.id);
    } else if (!user?.id && !loading) {
      setProfile(null);
      setIsAdmin(false);
      setProfileLoading(false);
    }
  }, [user?.id, fetchProfile, loading]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const { getSupabaseClient } = await import("@/lib/supabaseClient");
      const supabase = getSupabaseClient();
      // Usar URL explícita del env var — evita problemas con window.location.origin
      // y garantiza que coincida exactamente con el allowlist de Supabase.
      const callbackUrl = `${clientEnv.NEXT_PUBLIC_SITE_URL}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          // prompt=consent garantiza la pantalla completa de permisos en cada login
          queryParams: { prompt: "consent" },
        },
      });
      if (error) throw error;
    } catch (error) {
      logger.error("Error logging in with Google:", error);
    }
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setProfileLoading(false);
    currentUserIdRef.current = null;

    clearLegacyAuthCache();

    try {
      const { getSupabaseClient } = await import("@/lib/supabaseClient");
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    } catch (err) {
      logger.warn("signOut failed:", err);
    }
  }, []);

  const combinedLoading = loading || profileLoading;
  const contextValue = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      isAdmin,
      loading: combinedLoading,
      signInWithGoogle,
      signOut,
      authModalContext,
      showAuthModal,
      hideAuthModal,
    }),
    [
      user,
      session,
      profile,
      isAdmin,
      combinedLoading,
      signInWithGoogle,
      signOut,
      authModalContext,
      showAuthModal,
      hideAuthModal,
    ]
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}
