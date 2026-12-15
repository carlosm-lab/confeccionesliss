import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { GET, HEAD } from "../route";

describe("GET / HEAD /media/[...path] route handler", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("does not read cookies() or headers() so Edge CDN caching remains intact", () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/media/[...path]/route.ts"),
      "utf8"
    );
    expect(src).not.toMatch(/cookies\s*\(/);
    expect(src).not.toMatch(/\bheaders\s*\(/);
  });

  it("streams 200 image, sets immutable Edge headers, and strips upstream Set-Cookie", async () => {
    const imageBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46]);
    const upstreamHeaders = new Headers({
      "content-type": "image/webp",
      "content-length": String(imageBytes.byteLength),
      etag: '"abc-123"',
      "last-modified": "Tue, 15 Dec 2026 10:00:00 GMT",
      "cache-control": "public, max-age=3600",
      "x-robots-tag": "none",
      "set-cookie":
        "__cf_bm=blocked_cookie; HttpOnly; SameSite=None; Secure; Path=/; Domain=supabase.co",
    });

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(imageBytes, {
        status: 200,
        headers: upstreamHeaders,
      })
    );
    global.fetch = mockFetch as unknown as typeof fetch;

    const res = await GET(
      new Request("https://www.confeccionesliss.com/media/1783-scrub.webp"),
      { params: Promise.resolve({ path: ["1783-scrub.webp"] }) }
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/1783-scrub.webp",
      {
        method: "GET",
        redirect: "error",
        cache: "no-store",
      }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("content-length")).toBe("4");
    expect(res.headers.get("etag")).toBe('"abc-123"');
    expect(res.headers.get("last-modified")).toBe(
      "Tue, 15 Dec 2026 10:00:00 GMT"
    );
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=31536000, s-maxage=31536000, immutable"
    );
    expect(res.headers.get("cdn-cache-control")).toBe(
      "public, max-age=31536000, immutable"
    );
    expect(res.headers.get("vercel-cdn-cache-control")).toBe(
      "public, max-age=31536000, immutable"
    );
    expect(res.headers.get("x-robots-tag")).toBe("all");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("set-cookie")).toBeNull();

    const body = new Uint8Array(await res.arrayBuffer());
    expect(body).toEqual(imageBytes);
  });

  it("handles HEAD with 200 empty body, immutable Edge cache headers, and no Set-Cookie", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 200,
        headers: {
          "content-type": "image/jpeg; charset=utf-8",
          "cache-control": "private, no-cache",
          "set-cookie": "__cf_bm=head_cookie; Path=/",
        },
      })
    );
    global.fetch = mockFetch as unknown as typeof fetch;

    const res = await HEAD(
      new Request("https://www.confeccionesliss.com/media/folder/foto.jpg", {
        method: "HEAD",
      }),
      { params: Promise.resolve({ path: ["folder", "foto.jpg"] }) }
    );

    expect(mockFetch).toHaveBeenCalledWith(
      "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/folder/foto.jpg",
      {
        method: "HEAD",
        redirect: "error",
        cache: "no-store",
      }
    );
    expect(res.status).toBe(200);
    expect(res.body).toBeNull();
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=31536000, s-maxage=31536000, immutable"
    );
    expect(res.headers.get("cdn-cache-control")).toBe(
      "public, max-age=31536000, immutable"
    );
    expect(res.headers.get("vercel-cdn-cache-control")).toBe(
      "public, max-age=31536000, immutable"
    );
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("rejects traversal, hidden segments, empty arrays, and over-deep paths with 400 without fetching", async () => {
    const mockFetch = vi.fn();
    global.fetch = mockFetch as unknown as typeof fetch;

    const invalidCases = [
      [],
      [".."],
      ["sub", "..", "secret.webp"],
      [".hidden.webp"],
      ["a..b.webp"],
      ["bad segment.webp"],
      ["a", "b", "c", "d", "e.webp"],
    ];

    for (const segments of invalidCases) {
      const res = await GET(
        new Request("https://www.confeccionesliss.com/media/invalid"),
        { params: Promise.resolve({ path: segments }) }
      );
      expect(res.status).toBe(400);
      expect(res.headers.get("cache-control")).toBe("no-store");
    }

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects disallowed MIME types like SVG and HTML with 415 and Cache-Control no-store", async () => {
    for (const mime of ["image/svg+xml", "text/html; charset=utf-8", ""]) {
      const mockFetch = vi.fn().mockResolvedValue(
        new Response("<svg/>", {
          status: 200,
          headers: mime ? { "content-type": mime } : {},
        })
      );
      global.fetch = mockFetch as unknown as typeof fetch;

      const res = await GET(
        new Request("https://www.confeccionesliss.com/media/payload.svg"),
        { params: Promise.resolve({ path: ["payload.svg"] }) }
      );
      expect(res.status).toBe(415);
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("returns 404 with short TTL & noindex for upstream 404/400, and 502 with no-store for 500 or network error", async () => {
    for (const status of [404, 400]) {
      global.fetch = vi
        .fn()
        .mockResolvedValue(
          new Response("missing", { status })
        ) as unknown as typeof fetch;

      const res = await GET(
        new Request("https://www.confeccionesliss.com/media/missing.webp"),
        { params: Promise.resolve({ path: ["missing.webp"] }) }
      );
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBe(
        "public, max-age=60, s-maxage=60"
      );
      expect(res.headers.get("x-robots-tag")).toBe("noindex");
    }

    global.fetch = vi
      .fn()
      .mockResolvedValue(
        new Response("err", { status: 500 })
      ) as unknown as typeof fetch;
    const errRes = await GET(
      new Request("https://www.confeccionesliss.com/media/err.webp"),
      { params: Promise.resolve({ path: ["err.webp"] }) }
    );
    expect(errRes.status).toBe(502);
    expect(errRes.headers.get("cache-control")).toBe("no-store");

    global.fetch = vi
      .fn()
      .mockRejectedValue(new Error("network fail")) as unknown as typeof fetch;
    const netRes = await GET(
      new Request("https://www.confeccionesliss.com/media/net.webp"),
      { params: Promise.resolve({ path: ["net.webp"] }) }
    );
    expect(netRes.status).toBe(502);
    expect(netRes.headers.get("cache-control")).toBe("no-store");
  });
});
