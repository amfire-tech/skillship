"use client";

/*
 * File:    frontend/src/components/lp/useAdContext.ts
 * Purpose: What the page knows about the visitor's ad click: the click IDs
 *          and keyword (attribution.ts), the city from Google's location ID,
 *          and whether the visitor gets the free demo offer. Read once after the
 *          page mounts (the HTML is static, so the first render is generic).
 * Owner:   Navanish
 */

import { useEffect, useState } from "react";
import { captureAttribution, type Attribution } from "./attribution";
import { FREE_DEMO_CAMPAIGN_ID, GUJARAT_CITIES, NO_FOUNDER_VIDEO_CITIES } from "./content";
import { cityForLocation } from "./locations";

export type AdContext = {
  ready: boolean;
  attribution: Attribution;
  city: string;
  /** Free demo: in one of the 3 cities, or from their ads with the city unknown. */
  gujarat: boolean;
  noFounderVideo: boolean;
  fromGoogle: boolean;
};

const EMPTY: AdContext = { ready: false, attribution: {}, city: "", gujarat: false, noFounderVideo: false, fromGoogle: false };

export function readAdContext(): AdContext {
  const attribution = captureAttribution();
  const city = cityForLocation(attribution.loc);
  return {
    ready: true,
    attribution,
    city,
    gujarat: city ? GUJARAT_CITIES.includes(city) : attribution.utm_campaign === FREE_DEMO_CAMPAIGN_ID,
    noFounderVideo: NO_FOUNDER_VIDEO_CITIES.includes(city),
    fromGoogle: Boolean(attribution.gclid || attribution.gbraid || attribution.wbraid),
  };
}

export function useAdContext(): AdContext {
  const [ctx, setCtx] = useState<AdContext>(EMPTY);
  useEffect(() => setCtx(readAdContext()), []);
  return ctx;
}
