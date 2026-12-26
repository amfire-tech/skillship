/*
 * File:    frontend/src/components/lp/whatsapp.ts
 * Purpose: Everything behind the landing page's WhatsApp buttons: the ref, the
 *          tap log, saving the visitor's details as a lead, and the chat link.
 * Owner:   Navanish
 */

import { CONTACT, whatsappMessage, type Details, type Variant } from "./content";
import { pushDataLayer } from "./attribution";
import { readAdContext, type AdContext } from "./useAdContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const REF_KEY = "skillship_wa_ref";
const DETAILS_KEY = "skillship_wa_details";
const UNSENT_KEY = "skillship_wa_unsent";
const OPEN_EVENT = "skillship:open-whatsapp-form";
export const DETAILS_EVENT = "skillship:whatsapp-details";

/** "G-7OAA" from a Google ad click, "D-…" otherwise. Same for the whole visit. */
function visitRef(ctx: AdContext): string {
  let code = "0000";
  try {
    code = window.sessionStorage.getItem(REF_KEY) ?? "";
    if (!code) {
      code = Math.random().toString(36).slice(2, 6).toUpperCase();
      window.sessionStorage.setItem(REF_KEY, code);
    }
  } catch {
    /* storage blocked */
  }
  return `${ctx.fromGoogle ? "G" : "D"}-${code}`;
}

function device(ctx: AdContext): string {
  if (ctx.attribution.dev) return ctx.attribution.dev; // Google: m, c or t
  return /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "m" : "c";
}

function clickFields(ctx: AdContext, variant: Variant) {
  const a = ctx.attribution;
  return {
    gclid: a.gclid ?? "",
    gbraid: a.gbraid ?? "",
    wbraid: a.wbraid ?? "",
    utmSource: a.utm_source ?? "",
    utmMedium: a.utm_medium ?? "",
    utmCampaign: a.utm_campaign ?? "",
    utmTerm: a.utm_term ?? "",
    utmContent: a.utm_content ?? "",
    city: ctx.city,
    landingPage: a.landing_page ?? (window.location.pathname + window.location.search).slice(0, 500),
    landingVariant: variant,
  };
}

function post(path: string, body: string) {
  // keepalive: the request finishes even while WhatsApp takes over the screen.
  return fetch(`${API_BASE}/${path}/`, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body,
  });
}

/** Save one tap on a button. Never throws. */
export function logTap(button: string, variant: Variant) {
  const ctx = readAdContext();
  const a = ctx.attribution;
  const body = JSON.stringify({
    button,
    ref: visitRef(ctx),
    ...clickFields(ctx, variant),
    adGroupId: a.adgroup ?? "",
    matchType: a.mt ?? "",
    locationId: a.loc ?? "",
    device: device(ctx),
  });
  void post("whatsapp-taps", body).catch(() => undefined);
}

/** The details this visitor already gave, so no one is asked twice. */
export function readDetails(): Details | null {
  try {
    const raw = window.sessionStorage.getItem(DETAILS_KEY);
    return raw ? (JSON.parse(raw) as Details) : null;
  } catch {
    return null;
  }
}

function setUnsent(body: string | null) {
  try {
    if (body) window.localStorage.setItem(UNSENT_KEY, body);
    else window.localStorage.removeItem(UNSENT_KEY);
  } catch {
    /* storage blocked: the first try still goes out */
  }
}

async function send(body: string) {
  try {
    const res = await post("demo-requests", body);
    // 429 and 5xx are worth another try; anything else won't change.
    if (res.ok || (res.status < 500 && res.status !== 429)) setUnsent(null);
  } catch {
    /* offline: resendUnsent() tries again */
  }
}

/** Save the details as a lead. Kept on the phone until the server has it. */
export function saveLead(details: Details, variant: Variant) {
  const ctx = readAdContext();
  const body = JSON.stringify({
    channel: "whatsapp",
    ref: visitRef(ctx),
    principalName: details.name,
    phoneNumber: `+91${details.phone}`,
    schoolName: details.school,
    studentRange: "not-asked",
    ...clickFields(ctx, variant),
  });
  try {
    window.sessionStorage.setItem(DETAILS_KEY, JSON.stringify(details));
  } catch {
    /* storage blocked: they may be asked again */
  }
  setUnsent(body);
  void send(body);
  window.dispatchEvent(new Event(DETAILS_EVENT));
}

/** Send again a lead the server never confirmed. It keeps one per person. */
export function resendUnsent() {
  try {
    const body = window.localStorage.getItem(UNSENT_KEY);
    if (body) void send(body);
  } catch {
    /* storage blocked */
  }
}

function waLink(message: string) {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/** The link in the static HTML, before the page knows who is visiting. */
export function plainHref(variant: Variant) {
  return waLink(whatsappMessage({ gujarat: false, variant }));
}

export function chatHref(variant: Variant, details?: Details | null) {
  const ctx = readAdContext();
  return waLink(whatsappMessage({ gujarat: ctx.gujarat, variant, ref: visitRef(ctx), details }));
}

export function trackChatOpen(button: string) {
  const ctx = readAdContext();
  const ref = visitRef(ctx);
  pushDataLayer({ event: "contact_click", contact_method: "whatsapp", contact_position: button, whatsapp_ref: ref });
  pushDataLayer({ event: "whatsapp_click", whatsapp_ref: ref, tap_id: `${Date.now()}`, contact_position: button, lead_city: ctx.city });
}

export function openForm(button: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: button }));
}

export function onOpenForm(run: (button: string) => void) {
  const listener = (e: Event) => run((e as CustomEvent<string>).detail);
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}

/** 10 digits from however the number was typed or autofilled. */
export function cleanPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}
