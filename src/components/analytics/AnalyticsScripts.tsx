"use client";

import { useEffect, useState } from "react";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
  cleanupNonEssentialTracking,
  readCookieConsent,
} from "@/lib/cookieConsent";
import { clientEnv } from "@/lib/clientEnv";
import { GoogleAnalytics } from "./GoogleAnalytics";
import { MetaPixel } from "./MetaPixel";
import { GoogleMerchantWidget } from "./GoogleMerchantWidget";

interface AnalyticsScriptsProps {
  gaId?: string;
  pixelId?: string;
}

export function AnalyticsScripts({ gaId, pixelId }: AnalyticsScriptsProps) {
  const [consent, setConsent] = useState<{
    analytics: boolean;
    marketing: boolean;
  }>({
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    const syncConsent = () => {
      const prefs = readCookieConsent();
      setConsent({
        analytics: prefs.analytics,
        marketing: prefs.marketing,
      });
    };

    syncConsent();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === COOKIE_CONSENT_STORAGE_KEY) {
        syncConsent();
      }
    };

    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncConsent);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncConsent);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!consent.analytics || !consent.marketing) {
      cleanupNonEssentialTracking({
        analytics: consent.analytics,
        marketing: consent.marketing,
        gaId,
      });
    }
  }, [consent.analytics, consent.marketing, gaId]);

  if (!consent.analytics && !consent.marketing) {
    return null;
  }

  const merchantId =
    Number(clientEnv.NEXT_PUBLIC_GOOGLE_MERCHANT_ID) || 5773588467;

  return (
    <>
      {consent.analytics && (
        <>
          <GoogleAnalytics gaId={gaId} marketingConsent={consent.marketing} />
          <GoogleMerchantWidget
            merchantId={merchantId}
            position="BOTTOM_RIGHT"
            region="SV"
          />
        </>
      )}
      {consent.marketing && <MetaPixel pixelId={pixelId} />}
    </>
  );
}
