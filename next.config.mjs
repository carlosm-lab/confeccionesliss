/** @type {import('next').NextConfig} */
// fileURLToPath + URL reemplazan __dirname en ESM (.mjs)
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  turbopack: {
    // Fija el workspace root explícitamente para evitar que Turbopack
    // detecte erróneamente .next/dev/ como root (los package.json que
    // Next.js genera ahí confunden la detección automática).
    // Documentación: https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack#root-directory
    root: __dirname,

    // FIX: "Lit is in dev mode" warning en `next dev`.
    // Causa raíz: Turbopack activa la condición "development" del exports map
    // de @lit/reactive-element y lit-html durante dev, seleccionando los
    // archivos en ./development/ donde const DEV_MODE = true está hardcoded.
    // lit/index.js (dep de @aejkatappaja/phantom-ui) hace bare imports de
    // estos paquetes, que Turbopack resuelve via exports map → dev build.
    // El alias apunta directamente a los builds de producción, saltando la
    // resolución de export conditions. Fix real, no supresión.
    resolveAlias: {
      // '@lit/reactive-element/reactive-element.js' y 'lit-html/lit-html.js'
      // no están en los exports maps de sus paquetes, por lo que Turbopack
      // los resuelve via acceso directo al archivo (sin exports condition).
      // El archivo raíz .js es el build de producción (sin DEV_MODE = true).
      // Nota: NO usar path.resolve() — Turbopack en Windows no acepta rutas
      // absolutas con backslash ("windows imports are not implemented yet").
      '@lit/reactive-element': '@lit/reactive-element/reactive-element.js',
      'lit-html': 'lit-html/lit-html.js',
    },
  },
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.1.189"],
  async headers() {
    const isDev = process.env.NODE_ENV === 'development';
    
    const alwaysOnHeaders = [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-XSS-Protection', value: '0' },
    ];

    const scriptSrc =
      "'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://www.gstatic.com https://apis.google.com";

    const connectSrcBase =
      "'self' wss://cvbdqsxjfrbwovzpydng.supabase.co https://cvbdqsxjfrbwovzpydng.supabase.co https://cvbdqsxjfrbwovzpydng.supabase.in https://challenges.cloudflare.com https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://stats.g.doubleclick.net https://connect.facebook.net https://www.facebook.com https://apis.google.com https://www.gstatic.com";

    const connectSrc = isDev
      ? `${connectSrcBase} ws://localhost:* ws://127.0.0.1:* ws://192.168.1.189:*`
      : connectSrcBase;

    const cspDirectives = [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://fonts.googleapis.com https://www.gstatic.com",
      "img-src 'self' data: blob: https://lh3.googleusercontent.com https://cvbdqsxjfrbwovzpydng.supabase.co https://www.google-analytics.com https://www.googletagmanager.com https://www.facebook.com https://www.gstatic.com https://www.transparenttextures.com https://images.unsplash.com",
      "font-src 'self' data: https://cdnjs.cloudflare.com https://fonts.gstatic.com",
      `connect-src ${connectSrc}`,
      "frame-src 'self' https://challenges.cloudflare.com https://www.google.com https://apis.google.com https://www.gstatic.com",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "report-uri /api/csp-report",
    ].join('; ');

    const securityHeaders = [
      ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' }]),
      {
        key: 'Content-Security-Policy',
        value: `${cspDirectives};`,
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), interesting-features=()',
      },
    ];

    return [
      {
        // 0. HTTP Link preload para imagen LCP del hero en homepage.
        // Este header llega al navegador ANTES del HTML, activando la descarga
        // del recurso al primer byte de la conexión TCP, sin dependencia del
        // preload scanner ni del comportamiento de React 19.
        source: '/',
        headers: [
          {
            key: 'Link',
            value:
              '</images/hero/hero-home-440.webp>; rel=preload; as=image; fetchpriority=high',
          },
        ],
      },
      ...(isDev
        ? []
        : [
            {
              // 1. Assets estáticos Next.js en producción — inmutables, cachear 1 año
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]),
      {
        // 2. Imágenes públicas — cachear 7 días
        source: '/images/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' },
        ],
      },
      {
        // 3. Iconos y fuentes públicas — cachear 30 días
        source: '/(icons|fonts)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, immutable' },
        ],
      },
      {
        // 3.5. Imágenes públicas del catálogo bajo ruta propia de marca (/media/* -> Supabase Storage)
        source: '/media/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, s-maxage=31536000, immutable' },
          { key: 'X-Robots-Tag', value: 'all' },
        ],
      },
      {
        // 4. Rutas dinámicas / privadas / interactivas (evitar cache por completo)
        source: '/(admin|cuenta|api|auth)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, proxy-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
          { key: 'Surrogate-Control', value: 'no-store' },
          ...alwaysOnHeaders,
          ...securityHeaders,
        ],
      },
      {
        // 5. Rutas públicas (SSG optimizado para CDNs y navegadores) — Next.js maneja Cache-Control para no romper ISR
        source: '/((?!admin|cuenta|api|auth|media|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf|eot|otf|css|js|map)).*)',
        headers: [
          ...alwaysOnHeaders,
          ...securityHeaders,
        ],
      },
      {
        // 6. Endpoints dinámicos de OpenGraph Images (evitar que Googlebot Web los indexe como páginas HTML)
        source: '/(.*)opengraph-image(.*)',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/media/:path*",
        destination:
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/:path*",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        destination: "https://www.confeccionesliss.com/:path*",
        statusCode: 301,
        has: [{ type: "host", value: "confeccionesliss.com" }],
      },
      {
        source: "/producto/:id",
        destination: "/catalogo",
        permanent: true,
      },
    ];
  },
  images: {
    // 1 solo formato moderno (WebP: ~97% soporte en browserslist) — reduce transformaciones en 50%
    formats: ["image/webp"],
    // 1 sola calidad permitida — elimina variantes duplicadas por q=70/80/85/90
    qualities: [75],
    // Máxima duración de caché soportada (1 año = 31,536,000s)
    minimumCacheTTL: 31536000,
    // Breakpoints podados (4 deviceSizes + 4 imageSizes; todos imageSizes < min(deviceSizes))
    deviceSizes: [480, 750, 1080, 1920],
    imageSizes: [48, 96, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "cvbdqsxjfrbwovzpydng.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

};

export default nextConfig;
