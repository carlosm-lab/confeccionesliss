const SUPABASE_PRODUCT_IMAGES_ORIGIN =
  "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
  "image/gif",
]);

const VALID_SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;
const MAX_PATH_SEGMENTS = 4;

type MediaRouteContext = {
  params: Promise<{ path?: string[] }>;
};

function isValidMediaSegments(segments: unknown): segments is string[] {
  if (
    !Array.isArray(segments) ||
    segments.length < 1 ||
    segments.length > MAX_PATH_SEGMENTS
  ) {
    return false;
  }

  return segments.every(
    (segment) =>
      typeof segment === "string" &&
      !segment.includes("..") &&
      VALID_SEGMENT_RE.test(segment)
  );
}

function normalizeMimeType(rawContentType: string | null): string {
  if (!rawContentType) return "";
  return rawContentType.split(";")[0]?.trim().toLowerCase() ?? "";
}

async function handleMediaRequest(
  method: "GET" | "HEAD",
  context: MediaRouteContext
): Promise<Response> {
  const { path: segments } = await context.params;

  if (!isValidMediaSegments(segments)) {
    return new Response(method === "HEAD" ? null : "Bad Request", {
      status: 400,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const upstreamUrl = `${SUPABASE_PRODUCT_IMAGES_ORIGIN}/${segments
    .map(encodeURIComponent)
    .join("/")}`;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method,
      redirect: "error",
      cache: "no-store",
    });
  } catch {
    return new Response(method === "HEAD" ? null : "Bad Gateway", {
      status: 502,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (upstream.status === 404 || upstream.status === 400) {
    return new Response(method === "HEAD" ? null : "Not Found", {
      status: 404,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60",
        "X-Robots-Tag": "noindex",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (!upstream.ok) {
    return new Response(method === "HEAD" ? null : "Bad Gateway", {
      status: 502,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const mimeType = normalizeMimeType(upstream.headers.get("content-type"));
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return new Response(method === "HEAD" ? null : "Unsupported Media Type", {
      status: 415,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const headers = new Headers();
  headers.set("Content-Type", mimeType);

  for (const headerName of ["Content-Length", "ETag", "Last-Modified"]) {
    const value = upstream.headers.get(headerName);
    if (value) {
      headers.set(headerName, value);
    }
  }

  headers.set(
    "Cache-Control",
    "public, max-age=31536000, s-maxage=31536000, immutable"
  );
  headers.set("CDN-Cache-Control", "public, max-age=31536000, immutable");
  headers.set(
    "Vercel-CDN-Cache-Control",
    "public, max-age=31536000, immutable"
  );
  headers.set("X-Robots-Tag", "all");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(method === "HEAD" ? null : upstream.body, {
    status: 200,
    headers,
  });
}

export async function GET(
  _request: Request,
  context: MediaRouteContext
): Promise<Response> {
  return handleMediaRequest("GET", context);
}

export async function HEAD(
  _request: Request,
  context: MediaRouteContext
): Promise<Response> {
  return handleMediaRequest("HEAD", context);
}
