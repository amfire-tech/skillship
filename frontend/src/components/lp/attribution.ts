/*
 * File:    frontend/src/components/lp/attribution.ts
 * Purpose: Keep the Google Ads click IDs and UTM tags a visitor arrived with,
 *          so the lead they submit (now or within 90 days) carries its source.
 * Owner:   Navanish
 *
 * Why: Google Ads only proves a meeting came from an ad if the lead row holds
 * the click ID (gclid, or gbraid / wbraid for iOS app-to-web clicks). We save
 * them in localStorage on arrival because a principal often reads the page,
 * leaves, and returns later without the ?gclid in the URL.
 */

export const ATTRIBUTION_KEYS = [
  "gclid",
  "gbraid",
  "wbraid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  // From the ads' final URL suffix: loc={loc_physical_ms}, adgroup={adgroupid},
  // mt={matchtype}, dev={device}. Used for the city offer and the tap log.
  "loc",
  "adgroup",
  "mt",
  "dev",
] as const;

type AttributionKey = (typeof ATTRIBUTION_KEYS)[number];

export type Attribution = Partial<Record<AttributionKey, string>> & {
  landing_page?: string;
};

const STORAGE_KEY = "skillship_ad_attribution";
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000; // matches the 90-day click window

/** Read click IDs from the current URL; a new ad click replaces an older one. */
export function captureAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const fresh: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = params.get(key);
    if (value) fresh[key] = value.slice(0, 255);
  }

  try {
    if (Object.keys(fresh).length > 0) {
      fresh.landing_page = (window.location.pathname + window.location.search).slice(0, 500);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), data: fresh }));
      return fresh;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const stored = JSON.parse(raw) as { savedAt: number; data: Attribution };
    if (Date.now() - stored.savedAt > MAX_AGE_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return {};
    }
    return stored.data;
  } catch {
    // Private mode or blocked storage: still return what the URL had.
    return fresh;
  }
}

type DataLayerEvent = Record<string, unknown> & { event: string };

/** Push one event to Google Tag Manager's dataLayer. */
export function pushDataLayer(payload: DataLayerEvent) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push(payload);
}
