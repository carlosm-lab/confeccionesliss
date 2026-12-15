"use client";
import Script from "next/script";

const SAFE_GA_ID_REGEX = /^[A-Z0-9_-]{4,32}$/i;

export function GoogleAnalytics({ gaId }: { gaId?: string }) {
  const normalizedGaId = gaId?.trim();
  if (!normalizedGaId || !SAFE_GA_ID_REGEX.test(normalizedGaId)) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${normalizedGaId}`}
        strategy="afterInteractive"
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`
          window['ga-disable-${normalizedGaId}'] = false;
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${normalizedGaId}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
