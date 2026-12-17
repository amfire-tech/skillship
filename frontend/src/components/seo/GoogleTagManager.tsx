/*
 * File:    frontend/src/components/seo/GoogleTagManager.tsx
 * Purpose: Google Tag Manager container (GTM-NT4S9MZF), loaded on every page
 *          from the root layout. Google Ads conversion / remarketing tags are
 *          configured inside the GTM dashboard, not in this codebase.
 *          Not loaded on localhost, so local testing never reaches
 *          Skillship's Analytics or Google Ads.
 * Owner:   Pranav
 */

import Script from "next/script";

export const GTM_ID = "GTM-NT4S9MZF";

/** Loader script — render once inside <body> of the root layout. */
export function GoogleTagManager() {
  return (
    <Script id="gtm-init" strategy="afterInteractive">
      {`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))
        (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','${GTM_ID}');
      `}
    </Script>
  );
}

/** <noscript> fallback — render as the first child of <body>. */
export function GoogleTagManagerNoScript() {
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
        height="0"
        width="0"
        className="hidden invisible"
        title="Google Tag Manager"
      />
    </noscript>
  );
}
