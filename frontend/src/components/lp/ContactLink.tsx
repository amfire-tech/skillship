"use client";

/*
 * File:    frontend/src/components/lp/ContactLink.tsx
 * Purpose: A WhatsApp link that tracks the click. Used after a lead is saved
 *          ("Continue on WhatsApp", with the lead's details typed in) and as
 *          the fallback if the form fails to send.
 * Owner:   Navanish
 *
 * Tracking WhatsApp leads:
 *   1. Every click pushes `contact_click` (contact_method "whatsapp") to the
 *      dataLayer, with the same ref code. GTM sends it to GA4 and to a
 *      secondary Google Ads conversion "WhatsApp click".
 *   2. The pre-filled message carries a ref code, e.g. "Ref: G-SL-4KD2":
 *        G  = came from a Google ad (D = direct or other)
 *        SL = Composite Skill Lab page, LB = lab page
 *        4KD2 = a code unique to this visitor
 *      The person answering WhatsApp copies the ref into the lead tracker,
 *      so every chat can be traced to its source.
 */

import { useEffect, useState, type ReactNode } from "react";
import { CONTACT } from "./content";
import { captureAttribution, pushDataLayer } from "./attribution";

const REF_KEY = "skillship_wa_ref";

function visitorRef(variant: string): string {
  const a = captureAttribution();
  const fromAd = Boolean(a.gclid || a.gbraid || a.wbraid);
  let code = "";
  try {
    code = window.sessionStorage.getItem(REF_KEY) ?? "";
    if (!code) {
      code = Math.random().toString(36).slice(2, 6).toUpperCase();
      window.sessionStorage.setItem(REF_KEY, code);
    }
  } catch {
    code = "0000";
  }
  return `${fromAd ? "G" : "D"}-${variant === "skill-lab" ? "SL" : "LB"}-${code}`;
}

export function whatsappHref(message: string) {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function ContactLink({
  position,
  variant = "lab",
  message: customMessage,
  className,
  children,
}: {
  position: string;
  variant?: string;
  /** A ready message (e.g. the lead's details); replaces the default text. */
  message?: string;
  className?: string;
  children: ReactNode;
}) {
  const [ref, setRef] = useState("");
  useEffect(() => setRef(visitorRef(variant)), [variant]);

  const message = customMessage ?? `${CONTACT.whatsappMessage}${ref ? ` Ref: ${ref}` : ""}`;
  return (
    <a
      href={whatsappHref(message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        pushDataLayer({ event: "contact_click", contact_method: "whatsapp", contact_position: position, whatsapp_ref: ref })
      }
      className={className}
    >
      {children}
    </a>
  );
}
