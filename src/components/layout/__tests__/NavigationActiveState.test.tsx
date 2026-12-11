import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const mockUsePathname = vi.fn<() => string | null | undefined>(() => "/");
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    prefetch?: boolean;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/dynamic", () => ({
  default: () => () => null,
}));

vi.mock("@/components/ui/GuestBell", () => ({
  GuestBell: () => null,
}));

vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ cartCount: 0, setIsCartOpen: vi.fn() }),
}));

vi.mock("@/context/FavoritesContext", () => ({
  useFavorites: () => ({ favorites: [] }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: null, showAuthModal: vi.fn() }),
}));

vi.mock("@/context/NotificationContext", () => ({
  useNotifications: () => ({ unreadCount: 0 }),
}));

import { normalizePathname } from "@/lib/utils";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

describe("normalizePathname", () => {
  it("normalizes root variants including Vercel ISR /index to /", () => {
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("/index")).toBe("/");
    expect(normalizePathname("")).toBe("/");
    expect(normalizePathname(null)).toBe("/");
    expect(normalizePathname(undefined)).toBe("/");
  });

  it("normalizes nested /index and trailing slashes without altering valid paths", () => {
    expect(normalizePathname("/catalogo/")).toBe("/catalogo");
    expect(normalizePathname("/admin/index")).toBe("/admin");
    expect(normalizePathname("/catalogo/scrubs")).toBe("/catalogo/scrubs");
    expect(normalizePathname("/catalogo/universidades/ieproes")).toBe(
      "/catalogo/universidades/ieproes"
    );
  });
});

describe("Navbar & MobileBottomNav active state on initial load", () => {
  const originalResizeObserver = globalThis.ResizeObserver;

  beforeEach(() => {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    vi.clearAllMocks();
  });

  it.each(["/index", "/"])(
    "marks Inicio active across desktop/tablet pills, mobile dropdown, and mobile bottom bar when usePathname returns %s",
    (rawPathname) => {
      mockUsePathname.mockReturnValue(rawPathname);

      render(
        <>
          <Navbar />
          <MobileBottomNav />
        </>
      );

      // 1. Desktop & Tablet pill bar
      const desktopNav = screen.getByRole("navigation", {
        name: "Navegación principal",
      });
      const desktopInicio = within(desktopNav).getByRole("link", {
        name: "Inicio",
      });
      const desktopCatalogo = within(desktopNav).getByRole("link", {
        name: "Catálogo",
      });

      expect(desktopInicio).toHaveAttribute("aria-current", "page");
      expect(desktopInicio.className).toContain("bg-primary");
      expect(desktopInicio.className).toContain("text-white");
      expect(desktopCatalogo).not.toHaveAttribute("aria-current");
      expect(desktopCatalogo.className).toContain("bg-white");

      // 2. Mobile bottom bar
      const mobileNav = screen.getByRole("navigation", {
        name: "Navegación principal móvil",
      });
      const mobileInicio = within(mobileNav).getByRole("link", {
        name: "Inicio",
      });
      const mobileCatalogo = within(mobileNav).getByRole("link", {
        name: "Catálogo",
      });

      expect(mobileInicio).toHaveAttribute("aria-current", "page");
      expect(mobileInicio.className).toContain("text-primary");
      expect(mobileInicio.className).toContain("font-bold");
      expect(mobileCatalogo).not.toHaveAttribute("aria-current");
      expect(mobileCatalogo.className).toContain("text-slate-700");

      // 3. Mobile dropdown menu
      fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
      const dropdownInicio = screen
        .getAllByRole("link", { name: "Inicio" })
        .find((el) => el.className.includes("rounded-xl"));
      expect(dropdownInicio).toBeDefined();
      expect(dropdownInicio).toHaveAttribute("aria-current", "page");
      expect(dropdownInicio?.className).toContain("bg-primary");
      expect(dropdownInicio?.className).toContain("text-on-primary");
    }
  );

  it.each(["/catalogo", "/catalogo/scrubs"])(
    "marks Catálogo active and Inicio inactive when pathname is %s",
    (rawPathname) => {
      mockUsePathname.mockReturnValue(rawPathname);

      render(
        <>
          <Navbar />
          <MobileBottomNav />
        </>
      );

      const desktopNav = screen.getByRole("navigation", {
        name: "Navegación principal",
      });
      const desktopInicio = within(desktopNav).getByRole("link", {
        name: "Inicio",
      });
      const desktopCatalogo = within(desktopNav).getByRole("link", {
        name: "Catálogo",
      });

      expect(desktopInicio).not.toHaveAttribute("aria-current");
      expect(desktopInicio.className).toContain("bg-white");
      expect(desktopCatalogo).toHaveAttribute("aria-current", "page");
      expect(desktopCatalogo.className).toContain("bg-primary");

      const mobileNav = screen.getByRole("navigation", {
        name: "Navegación principal móvil",
      });
      const mobileInicio = within(mobileNav).getByRole("link", {
        name: "Inicio",
      });
      const mobileCatalogo = within(mobileNav).getByRole("link", {
        name: "Catálogo",
      });

      expect(mobileInicio).not.toHaveAttribute("aria-current");
      expect(mobileInicio.className).toContain("text-slate-700");
      expect(mobileCatalogo).toHaveAttribute("aria-current", "page");
      expect(mobileCatalogo.className).toContain("text-primary");
    }
  );
});
