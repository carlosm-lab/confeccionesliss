# Vercel Image Optimization (5K/5K Quota) — Audit & Remediation Report

**Repository:** `https://github.com/carlosm-lab/confeccionesliss` (`master`)
**Date:** 2026-12-10
**Framework:** Next.js `16.2.9` (App Router + Turbopack), React `19.2.4`, TypeScript `6.0.2`

---

## 1. Executive Summary & Root Cause Analysis

Production hit Vercel's Hobby plan limit of **5,000 / 5,000 monthly `Image Optimization - Transformations`**, causing uncached `/_next/image` requests to fail with HTTP `402 Payment Required` and leaving product cards, galleries, avatars, and editorial images broken across the site.

### Root Cause Breakdown

1. **SSG & On-Demand Revalidation are NOT the cause:**
   - Next.js Full Route Cache and `revalidatePath()` regenerate HTML and RSC payloads only.
   - Vercel bills an Image Optimization transformation **exclusively** when a browser or crawler hits `/_next/image?url=...&w=...&q=...` on a cache `MISS` or `STALE` entry.
2. **Combinatorial Variant Explosion in `next.config.mjs`:**
   - `formats: ["image/avif", "image/webp"]` doubled every image's transformation count (AVIF for modern browsers, WebP for crawlers/older clients).
   - `deviceSizes: [360, 414, 480, 640, 750, 828, 1080, 1200, 1920]` (9 widths) + `imageSizes: [16, 32, 48, 64, 96, 128, 256, 384]` (8 widths) created **17 width buckets**.
   - `qualities: [75, 80, 90]` (3 config qualities) plus **unaligned call sites** (`quality={70}` in `CartDrawer.tsx`, `Navbar.tsx`, `SearchModal.tsx`; `quality={85}` in `ProductDetailClient.tsx`; `quality={80}` in `ProductDetailClient.tsx`, `HeroImageCarousel.tsx`) multiplied cache keys further.
   - Each responsive image could generate up to `17 × 2 × 3 = 102` theoretical variants (practically ~34–51 transformations per image across ~91+ catalog products and editorial pages), rapidly exhausting the 5,000/month quota under organic + crawler traffic.
3. **Unprotected `next/image` Usage & Redundant Proxy Hits:**
   - 42 source files imported `next/image` directly with **zero fallback** when `/_next/image` returned HTTP `402`.
   - `src/components/seo/ServiciosPrincipales.tsx` routed 3 already pre-optimized 15–27 KB WebPs (`/images/categorias/*.webp`) through `/_next/image` on every homepage visit, whereas `CategoryHubClient.tsx` already marked the same assets `unoptimized`.

---

## 2. SSG & On-Demand Revalidation Audit (R2)

A full source audit across `src/app/**`, `src/proxy.ts`, `src/actions/*`, and `src/app/api/revalidate/route.ts` confirmed strict adherence to **`SSG pages only`** and **`Revalidation On Demand Only`**:

| Route Group / Path                                                   | Next.js Mode                                | Source Directive / Notes                                                                                                         |
| -------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/` (`src/app/(public)/page.tsx`)                                    | `○ (Static)` (`Revalidate: 5m, Expire: 1y`) | `export const revalidate = 3600;` + `getRecentProducts(10)` (`unstable_cache` 300s) + on-demand `revalidatePath("/")`            |
| `/catalogo`                                                          | `○ (Static)`                                | `export const revalidate = false;` + on-demand `revalidatePath("/catalogo")`                                                     |
| `/catalogo/[sector]` (10 sectors)                                    | `● (SSG)`                                   | `export const dynamicParams = false;` + `generateStaticParams()` + on-demand `revalidatePath`                                    |
| `/catalogo/[sector]/[id]`                                            | `● (SSG)`                                   | `export const dynamicParams = true; export const revalidate = false;` + `generateStaticParams()` + `src/proxy.ts` real 404 guard |
| `/catalogo/universidades`                                            | `○ (Static)`                                | Static client hub + `layout.tsx` metadata                                                                                        |
| `/catalogo/universidades/[universidad]` (6 univs)                    | `● (SSG)`                                   | `export const dynamicParams = false;` + `generateStaticParams()` + on-demand `revalidatePath`                                    |
| `/catalogo/universidades/[universidad]/[id]`                         | `● (SSG)`                                   | `export const dynamicParams = true; export const revalidate = false;` + `generateStaticParams()` + `src/proxy.ts` real 404 guard |
| `/servicios`, `/servicios/[slug]` (5 slugs)                          | `○ (Static)` / `● (SSG)`                    | `dynamicParams = false` + `generateStaticParams()`                                                                               |
| `/contacto`                                                          | `○ (Static)` (`Revalidate: 1h, Expire: 1y`) | `export const revalidate = 3600;`                                                                                                |
| `/legal`, `/legal/*` (21 subpages)                                   | `○ (Static)`                                | `export const dynamic = "force-static";`                                                                                         |
| `/empresa`, `/empresa/*` (10 subpages)                               | `○ (Static)`                                | Default static prerender                                                                                                         |
| `/ayuda`, `/blog`, `/cuenta`, `/links`, `/mantenimiento`, `/updates` | `○ (Static)`                                | Default static prerender (`/blog` gated by `proxy.ts` + `notFound()`)                                                            |
| `/admin`, `/admin/*` (8 routes)                                      | `○ (Static)`                                | Static client shells protected by `src/proxy.ts` server-side JWT check                                                           |
| `/confirmacion-pedido`                                               | `ƒ (Dynamic)`                               | Intentional `export const revalidate = 0;` (`sessionStorage` checkout confirmation, `noindex`)                                   |
| `/api/revalidate`, `/api/csp-report`, `/auth/callback`               | `ƒ (Dynamic)`                               | Route handlers (`revalidate` uses `dynamic = "force-dynamic"` + `timingSafeEqual`)                                               |
| `/sitemap.xml`, `/robots.txt`, `/**/opengraph-image*`                | `○ (Static)`                                | Static / prerendered metadata endpoints                                                                                          |

**Zero** changes were made to page generation directives, `generateStaticParams`, `revalidatePath`, `src/proxy.ts`, `src/actions/*`, or `src/app/api/revalidate/route.ts`.

---

## 3. Changes Implemented (R3, R4, R5)

### 3.1 Image Config Optimization (`next.config.mjs`)

Updated only the `images` block (leaving `remotePatterns`, `headers()`, `redirects()`, `turbopack`, and `experimental` untouched):

- `formats: ["image/webp"]` — single modern format (~97% coverage in project `browserslist`), cutting format permutations by 50%.
- `qualities: [75]` — single allowed quality level, eliminating duplicate quality variants.
- `minimumCacheTTL: 31536000` — maximum supported 1-year server/edge cache duration.
- `deviceSizes: [480, 750, 1080, 1920]` & `imageSizes: [48, 96, 256, 384]` — pruned to 8 total width buckets (satisfying Next.js 16's `max(imageSizes) < min(deviceSizes)` invariant).
- **No global `unoptimized: true`** — Vercel continues serving cached optimized WebP images whenever quota is available.
- **Impact:** Theoretical maximum permutations drop from `17 × 2 × 3 = 102` (practically ~34–51 per image) to `8 × 1 × 1 = 8` (`1–4` typical), a **>75–85% reduction** in transformation consumption.

### 3.2 Hybrid Fallback Utility & 402 Circuit Breaker (`src/lib/imageFallback.ts`)

Pure client-safe utility (`type: "lib"`, zero server/env/React imports):

- `shouldBypassImageOptimization(src)` — automatically bypasses `/_next/image` for empty strings, `data:`, `blob:`, and `.svg` URLs (ignoring `?query` and `#hash`).
- `useSyncExternalStore`-compatible circuit breaker store (`subscribeOptimizationFallback`, `getOptimizationFallbackSnapshot`, `getOptimizationFallbackServerSnapshot`).
- `syncCircuitBreakerFromStorage()` — safely reads `sessionStorage` (`cl_img_opt_bypass_until`) post-hydration to honor an active 15-minute (`QUOTA_BYPASS_TTL_MS`) bypass window across route navigations.
- `probeAndTripOnQuotaExceeded(proxyUrl)` — deduplicates concurrent `GET` probes (`cache: "no-store"`, cancelling response bodies immediately, clearing `inFlightProbe` in `try/finally`) and **only** trips the global circuit breaker when `/_next/image` returns HTTP **`402`**. Single broken origin images (`404`/`400`) are isolated and do **not** disable optimization site-wide.

### 3.3 Resilient Drop-In Component (`src/components/ui/ResilientImage.tsx`)

`"use client"` wrapper around `next/image` (named export `ResilientImage`, accepting `ImageProps` plus optional `fallbackSrc?: string`):

- **Hydration-Safe Optimization First:** Uses `useSyncExternalStore` (initial client snapshot matches SSR `false`) and syncs `sessionStorage` inside `useEffect` post-hydration — zero React hydration mismatches and zero synchronous `setState` in `useEffect`.
- **Clean Remount Without CLS:** Switches `key={effectiveUnoptimized ? "direct" : "optimized"}` when falling back from `/_next/image` to direct origin (`unoptimized={true}`), resetting `NextImage`'s internal state while preserving exact box geometry (`fill`, `width`, `height`, `sizes`, `className`, `style`).
- **Loop Guard & Optional `fallbackSrc`:** Retries `/_next/image` -> direct origin `src` -> optional `fallbackSrc` (once), then invokes user `onError` on terminal failure with zero infinite loops.
- **`StaticImport` + `fallbackSrc` Safety:** Derives `width`/`height` from `StaticImageData` if `!fill` and clears `placeholder="blur"` when switching from a `StaticImport` to a string `fallbackSrc` without `blurDataURL`.

### 3.4 Codebase Migration & `quality` Alignment

- Replaced all 42 `next/image` consumer files across `(public)`, `(admin)`, `layout`, `cart`, `catalogo`, `seo`, `servicios`, `empresa`, `admin`, and `ui` with `ResilientImage` (`src/components/ui/ResilientImage.tsx` is the sole `next/image` component consumer).
- Aligned all explicit `quality` props to `75` across `CartDrawer.tsx`, `Navbar.tsx`, `SearchModal.tsx`, `ProductDetailClient.tsx` (2 sites), and `HeroImageCarousel.tsx`.
- Added `unoptimized` to the 3 pre-optimized 15–27 KB `/images/categorias/*.webp` assets in `src/components/seo/ServiciosPrincipales.tsx`.
- Preserved native `<img>` / `<picture>` / OpenGraph implementations untouched (`StaticHeroImage.tsx`, `BlogCard.tsx`, `BlogIndexClient.tsx`, `UniversityHubClient.tsx`, `ProductReviews.tsx`, `opengraph-image.tsx`, `legalOgHelper.tsx`).

### 3.5 Automated Tests (Vitest)

Added **34 automated tests** across 3 test files:

- `src/lib/__tests__/imageFallback.test.ts` (20 tests): URL normalization, SVG/`data:`/`blob:` bypass, `402` probe tripping, probe deduplication, non-`402` (`404`/`500`/network error) isolation, `sessionStorage` TTL sync/expiry, private-browsing `try/catch` safety, and throwing `sessionStorage` getter (`SecurityError`) protection.
- `src/components/ui/__tests__/ResilientImage.test.tsx` (10 tests): normal `/_next/image` proxy rendering, `402` fallback to direct origin, non-`402` isolation, pre-open circuit breaker, `fallbackSrc` secondary retry + terminal loop guard (including empty `src=""`), `StaticImport` + `fallbackSrc` dimension/blur handling, hydration parity, and geometry/class preservation.
- `src/components/catalogo/__tests__/CatalogImageFallback.test.tsx` (4 tests): real `CatalogProductCard` integration in normal mode and simulated HTTP `402` mode.

### 3.6 Build, Quality Gates & Live Runtime Verification

- **TypeScript (`npx tsc --noEmit`):** Passed with 0 errors.
- **ESLint (`npm run lint`):** Passed with 0 errors across all modified/created files (only 2 pre-existing unrelated warnings in `.backup/ai-chat-system/...` and `public/mockServiceWorker.js`).
- **Automated Tests (`npm run test`):** 34 / 34 Vitest tests passing across 3 test suites.
- **Dead-Code Analysis (`npm run dead-code` / `knip`):** 0 new unused files, exports, or dependencies (only the pre-existing `lint-staged` `devDependencies` warning).
- **Production Build (`npm run build`):** Completed cleanly with **111 / 111** static/SSG routes matching the baseline `○ (Static)` / `● (SSG)` output.
- **Live Runtime & Simulated `402` Browser Check (`next start` + Chrome CDP):** Verified normal `/_next/image` optimized asset loading and simulated HTTP `402` interception swapping seamlessly to direct origin URLs with visible images (`complete && naturalWidth > 0`), zero broken-image states, zero layout regressions, and zero React hydration errors.

---

## 4. Technical Decisions & Trade-offs

- **WebP-Only (`formats: ["image/webp"]`) vs AVIF+WebP:** Eliminates 50% of Vercel transformations with ~97% browser support across the configured `browserslist`; AVIF's marginal compression gain does not justify doubling the 5K/month transformation budget.
- **Single Quality (`75`) & Pruned Breakpoints (`480, 750, 1080, 1920` + `48, 96, 256, 384`):** Prevents near-duplicate width/quality cache keys while covering mobile, tablet, desktop, and thumbnail viewports cleanly.
- **`402`-Specific 15-Minute `sessionStorage` Circuit Breaker vs Per-Image Fallback Only:** Once Vercel returns `402`, every uncached `/_next/image` call would otherwise waste a failed round-trip before falling back; the 15-minute session breaker avoids cascading broken loads while automatically allowing re-check in new sessions or after 15 minutes.
- **`useSyncExternalStore` + Post-Hydration `useEffect`:** Guarantees SSR HTML and initial client render match byte-for-byte (`circuitOpen === false` initially), then immediately switches to origin fallback post-hydration if `sessionStorage` holds an active `402` bypass timestamp.
- **CSP Verification (`next.config.mjs:58`):** `img-src` already permits `'self' data: blob: https://lh3.googleusercontent.com https://cvbdqsxjfrbwovzpydng.supabase.co ...` and `connect-src` already permits `'self'`. Direct origin fallback and the `/_next/image` `402` probe require **zero** CSP weakening.

---

## 5. Pending Items & Operational Recommendations

1. **Post-Reset Quota Monitoring:** Monitor `Vercel -> Image Optimization -> Transformations` on `vercel.com/carlosm-lab` after the next monthly billing reset to confirm transformation volume remains well below 5,000/month.
2. **Live Dashboard Timestamp Confirmation:** During the automated remediation session, `chrome-devtools-beta` MCP timed out connecting to Chrome Beta, so live Vercel/Supabase dashboard analytics and exact billing-cycle reset timestamps could not be read automatically and should be verified directly in `vercel.com/carlosm-lab`.
3. **Pre-Existing Repository Items (Untouched per Scope):**
   - `knip` reports 1 pre-existing unused `devDependencies` warning for `lint-staged`.
   - `public/mockServiceWorker.js` remains untracked in the working tree and is intentionally excluded from commits.
   - Pre-existing `Servicios*` external `transparenttextures.com` CSP notes from prior audit history (`REPORTE_FORENSE_REMEDIACION_404.md`) remain unchanged outside the scope of this remediation.
