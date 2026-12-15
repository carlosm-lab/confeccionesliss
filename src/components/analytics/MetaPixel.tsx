"use client";
import Script from "next/script";

const SAFE_PIXEL_ID_REGEX = /^\d{5,25}$/;

export function MetaPixel({ pixelId }: { pixelId?: string }) {
  const normalizedPixelId = pixelId?.trim();
  if (!normalizedPixelId || !SAFE_PIXEL_ID_REGEX.test(normalizedPixelId)) {
    return null;
  }

  return (
    <Script id="meta-pixel-init" strategy="afterInteractive">
      {`
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${normalizedPixelId}');
        fbq('track', 'PageView');
      `}
    </Script>
  );
}
