"use client";
import { useEffect } from "react";
import Script from "next/script";

const SAFE_GA_ID_REGEX = /^[A-Z0-9_-]{4,32}$/i;

export function GoogleAnalytics({
  gaId,
  marketingConsent = false,
}: {
  gaId?: string;
  marketingConsent?: boolean;
}) {
  const normalizedGaId = gaId?.trim();
  const adConsentState = marketingConsent ? "granted" : "denied";

  useEffect(() => {
    if (!normalizedGaId || !SAFE_GA_ID_REGEX.test(normalizedGaId)) return;
    const win = window as Window & { gtag?: (...args: unknown[]) => void };
    if (typeof win.gtag === "function") {
      win.gtag("consent", "update", {
        ad_storage: adConsentState,
        ad_user_data: adConsentState,
        ad_personalization: adConsentState,
        analytics_storage: "granted",
      });
    }
  }, [normalizedGaId, adConsentState]);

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
          gtag('consent', 'default', {
            ad_storage: '${adConsentState}',
            ad_user_data: '${adConsentState}',
            ad_personalization: '${adConsentState}',
            analytics_storage: 'granted'
          });
          gtag('js', new Date());
          gtag('config', '${normalizedGaId}', {
            anonymize_ip: true,
            allow_google_signals: ${marketingConsent ? "true" : "false"},
            allow_ad_personalization_signals: ${marketingConsent ? "true" : "false"}
          });
        `}
      </Script>
    </>
  );
}
