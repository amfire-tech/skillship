"use client";

/*
 * File:    frontend/src/components/lp/WhatsAppButton.tsx
 * Purpose: "Chat on WhatsApp": opens WhatsApp straight away (no form) with a
 *          short message typed in, and logs the tap so the chat can be traced
 *          back to its ad click.
 * Owner:   Navanish
 *
 * Why a tap log: a WhatsApp chat shows the sender's number but not where they
 * came from, and people delete ref codes from typed messages. So every tap
 * saves a row (time, click ID, keyword, ad group, city, device) to the CRM
 * (/api/v1/whatsapp-taps/) and the "Skillship Leads" Google Sheet ("WhatsApp
 * taps" tab). When a chat arrives on WhatsApp a minute later, the team
 * matches it to the tap by time and makes it a lead with the click ID.
 *
 * Tracking contract (GTM-NT4S9MZF): every tap pushes `contact_click`
 * (contact_method "whatsapp", contact_position, whatsapp_ref), the event the
 * existing "WhatsApp click" setup listens to, and `whatsapp_click` with the
 * tap id, for a Google Ads conversion "WhatsApp chat tap" (count: one).
 *
 * The link is a normal <a href="https://wa.me/..." target="_blank">: the tap
 * log goes out with fetch keepalive, so nothing waits and nothing is lost if
 * the page is left.
 */

import { useEffect, useState, type ReactNode } from "react";
import { CONTACT, whatsappMessage, type Variant } from "./content";
import { pushDataLayer } from "./attribution";
import { readAdContext, type AdContext } from "./useAdContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const REF_KEY = "skillship_wa_ref";

function visitorCode(): string {
  try {
    let code = window.sessionStorage.getItem(REF_KEY) ?? "";
    if (!code) {
      code = Math.random().toString(36).slice(2, 6).toUpperCase();
      window.sessionStorage.setItem(REF_KEY, code);
    }
    return code;
  } catch {
    return "0000";
  }
}

function device(ctx: AdContext): string {
  if (ctx.attribution.dev) return ctx.attribution.dev; // Google: m, c or t
  return /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "m" : "c";
}

export function whatsappHref(message: string) {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/** Save one tap in the CRM (and, from there, the Sheet). Never throws. */
function logTap(ctx: AdContext, button: string, ref: string, variant: Variant): string {
  const tapId = `${Date.now()}`;
  const a = ctx.attribution;
  try {
    void fetch(`${API_BASE}/whatsapp-taps/`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        button,
        ref,
        gclid: a.gclid ?? "",
        gbraid: a.gbraid ?? "",
        wbraid: a.wbraid ?? "",
        utmSource: a.utm_source ?? "",
        utmMedium: a.utm_medium ?? "",
        utmCampaign: a.utm_campaign ?? "",
        utmTerm: a.utm_term ?? "",
        utmContent: a.utm_content ?? "",
        adGroupId: a.adgroup ?? "",
        matchType: a.mt ?? "",
        locationId: a.loc ?? "",
        city: ctx.city,
        device: device(ctx),
        landingPage: a.landing_page ?? (window.location.pathname + window.location.search).slice(0, 500),
        landingVariant: variant,
      }),
    }).catch(() => undefined);
  } catch {
    /* an old browser without keepalive: the GTM event below still counts it */
  }
  return tapId;
}

export function WhatsAppButton({
  button,
  variant,
  className,
  children,
}: {
  /** Where on the page: "hero", "top_bar", "sticky", "final", "section". */
  button: string;
  variant: Variant;
  className?: string;
  children: ReactNode;
}) {
  const [href, setHref] = useState(() => whatsappHref(CONTACT.whatsappMessage));
  const [ref, setRef] = useState("");

  useEffect(() => {
    const ctx = readAdContext();
    const r = `${ctx.fromGoogle ? "G" : "D"}-${visitorCode()}`;
    setRef(r);
    setHref(whatsappHref(whatsappMessage({ gujarat: ctx.gujarat, city: ctx.city, ref: r, variant })));
  }, [variant]);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => {
        const ctx = readAdContext();
        const tapId = logTap(ctx, button, ref, variant);
        pushDataLayer({ event: "contact_click", contact_method: "whatsapp", contact_position: button, whatsapp_ref: ref });
        pushDataLayer({ event: "whatsapp_click", whatsapp_ref: ref, tap_id: tapId, contact_position: button, lead_city: ctx.city });
      }}
    >
      {children}
    </a>
  );
}

export function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4Z" />
    </svg>
  );
}
