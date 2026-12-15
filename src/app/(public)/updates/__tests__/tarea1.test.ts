import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";

const { mockNotFound, mockGetAllProductsForSitemap, mockRpc, mockEnv } =
  vi.hoisted(() => ({
    mockNotFound: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
    mockGetAllProductsForSitemap: vi.fn().mockResolvedValue([]),
    mockRpc: vi.fn().mockResolvedValue({ data: false }),
    mockEnv: {
      NODE_ENV: "production" as "development" | "test" | "production",
      NEXT_PUBLIC_HOME_ONLY: "false" as "true" | "false",
      NEXT_PUBLIC_ENABLE_BLOG: "false" as "true" | "false",
      NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
      NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    },
  }));

vi.mock("next/navigation", () => ({
  notFound: mockNotFound,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("@/lib/catalogService", () => ({
  getAllProductsForSitemap: mockGetAllProductsForSitemap,
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
  })),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    rpc: mockRpc,
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      not: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    })),
  })),
}));

vi.mock("@/app/(dev)/sandbox/SandboxClient", () => ({
  SandboxClient: () =>
    React.createElement(
      "div",
      { "data-testid": "sandbox-client" },
      "Sandbox Client"
    ),
}));

import { metadata as updatesMetadata } from "../page";
import sitemap from "@/app/sitemap";
import { CHANGELOG } from "@/data/changelog";
import SandboxPage from "@/app/(dev)/sandbox/page";
import { proxy } from "@/proxy";

describe("Tarea 1 — Updates, Sitemap, Sandbox & Proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.NODE_ENV = "production";
    mockEnv.NEXT_PUBLIC_HOME_ONLY = "false";
    mockEnv.NEXT_PUBLIC_ENABLE_BLOG = "false";
    mockRpc.mockResolvedValue({ data: false });
    mockGetAllProductsForSitemap.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("/updates metadata robots", () => {
    it("exports robots with index: false, follow: true and googleBot index: false, follow: true", () => {
      expect(updatesMetadata.robots).toEqual({
        index: false,
        follow: true,
        googleBot: {
          index: false,
          follow: true,
        },
      });
    });
  });

  describe("sitemap()", () => {
    it("excludes /updates and /sandbox from the generated sitemap", async () => {
      const entries = await sitemap();
      const urls = entries.map((entry) => entry.url);

      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) {
        const pathname = new URL(url).pathname;
        expect(pathname).not.toBe("/updates");
        expect(pathname.startsWith("/updates/")).toBe(false);
        expect(pathname).not.toBe("/sandbox");
        expect(pathname.startsWith("/sandbox/")).toBe(false);
      }
    });
  });

  describe("CHANGELOG sanitization", () => {
    const FORBIDDEN_TERMS = [
      "/api/revalidate",
      "RPC",
      "Supabase",
      "killswitch",
      "OWASP",
      "CSP",
      "Tailwind",
      "useBodyScrollLock",
      "CartDrawer",
      "GuestBell",
      "SSR",
      "ISR",
      "PageSpeed",
      "mi-cuenta",
      "payload HTML",
    ] as const;

    it("contains zero leaked internal terms in CHANGELOG", () => {
      const serialized = CHANGELOG.map((group) => ({
        version: group.version,
        label: group.label,
        dateRange: group.dateRange,
        entries: group.entries.map((entry) => ({
          id: entry.id,
          date: entry.date,
          category: entry.category,
          title: entry.title,
          description: entry.description,
          note: entry.note ?? "",
          commit: entry.commit ?? "",
        })),
      }));

      const fullText = JSON.stringify(serialized);

      for (const term of FORBIDDEN_TERMS) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        expect(
          regex.test(fullText),
          `Found leaked internal term "${term}" in CHANGELOG`
        ).toBe(false);
      }
    });
  });

  describe("SandboxPage", () => {
    it("calls notFound() when NODE_ENV === 'production'", () => {
      vi.stubEnv("NODE_ENV", "production");

      expect(() => SandboxPage()).toThrow("NEXT_NOT_FOUND");
      expect(mockNotFound).toHaveBeenCalledTimes(1);
    });

    it("renders SandboxClient in non-production environments", () => {
      vi.stubEnv("NODE_ENV", "development");

      render(SandboxPage());

      expect(mockNotFound).not.toHaveBeenCalled();
      expect(screen.getByTestId("sandbox-client")).toBeInTheDocument();
    });
  });

  describe("proxy()", () => {
    it("rewrites /sandbox and /sandbox/test to /not-found with HTTP 404 when env.NODE_ENV === 'production'", async () => {
      mockEnv.NODE_ENV = "production";

      for (const path of ["/sandbox", "/sandbox/test"]) {
        const req = new NextRequest(`https://www.confeccionesliss.com${path}`);
        const res = await proxy(req);

        expect(res.status).toBe(404);
        const rewriteTarget = res.headers.get("x-middleware-rewrite");
        expect(rewriteTarget).not.toBeNull();
        expect(new URL(rewriteTarget!).pathname).toBe("/not-found");
      }
    });

    it("does not return 404 for /sandbox or /sandbox/test in development", async () => {
      mockEnv.NODE_ENV = "development";

      for (const path of ["/sandbox", "/sandbox/test"]) {
        const req = new NextRequest(`http://localhost:3000${path}`);
        const res = await proxy(req);

        expect(res.status).not.toBe(404);
        expect(res.headers.get("x-middleware-rewrite")).toBeNull();
      }
    });
  });
});
