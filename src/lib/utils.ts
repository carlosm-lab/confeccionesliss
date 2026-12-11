import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normaliza el pathname devuelto por usePathname() en Next.js App Router.
 * En despliegues SSG/ISR de Vercel, la ruta raíz "/" (index.html / index.rsc)
 * serializa canonicalUrl como ["", "index"], haciendo que usePathname()
 * devuelva "/index" en la carga inicial hasta que ocurre una navegación SPA.
 */
export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname || pathname === "" || pathname === "/index") {
    return "/";
  }
  if (pathname.length > 1 && pathname.endsWith("/index")) {
    return pathname.slice(0, -"/index".length) || "/";
  }
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}
