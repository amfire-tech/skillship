"use client";

/*
 * File:    frontend/src/components/lp/WhatsAppFirst.tsx
 * Purpose: The "WhatsApp us" button in the top bar. It does not open
 *          WhatsApp straight away: it takes the visitor to the demo form,
 *          and once the form is sent, WhatsApp opens with their details.
 *          So every WhatsApp chat is also a saved lead with its ad click ID.
 *          A link with `?wa=1` (the "WhatsApp Us Now" ad sitelink) does the
 *          same on arrival: the form comes first, then WhatsApp opens.
 * Owner:   Navanish
 */

import { useEffect } from "react";
import { pushDataLayer } from "./attribution";

export const WA_INTENT_KEY = "skillship_wa_intent";
export const WA_INTENT_EVENT = "skillship:wa-intent";

export function WhatsAppFirst({ className }: { className?: string }) {
  // Arrived through a `?wa=1` link: switch the forms to "WhatsApp after
  // submit" and take the visitor to the top form. Its own event name, not
  // `contact_click`, so the "WhatsApp click" conversion only counts real taps.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("wa") !== "1") return;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(WA_INTENT_KEY) === "1";
      window.sessionStorage.setItem(WA_INTENT_KEY, "1");
    } catch {
      /* storage blocked: the event below still switches the forms */
    }
    // Once per visit (a reload, or React running the effect twice, adds none).
    if (!seen) pushDataLayer({ event: "whatsapp_link_arrival" });
    // Next frame, so the forms' listeners are attached before the event fires.
    const t = window.setTimeout(() => {
      window.dispatchEvent(new Event(WA_INTENT_EVENT));
      document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <a
      href="#book"
      className={className}
      onClick={(e) => {
        e.preventDefault();
        try {
          window.sessionStorage.setItem(WA_INTENT_KEY, "1");
        } catch {
          /* storage blocked: the form still works */
        }
        pushDataLayer({ event: "contact_click", contact_method: "whatsapp", contact_position: "top_bar" });
        window.dispatchEvent(new Event(WA_INTENT_EVENT));
        document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4Z" />
      </svg>
      WhatsApp us
    </a>
  );
}
