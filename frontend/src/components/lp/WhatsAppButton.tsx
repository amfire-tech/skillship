"use client";

/*
 * File:    frontend/src/components/lp/WhatsAppButton.tsx
 * Purpose: "Chat on WhatsApp": asks for name, mobile and school in a small box
 *          (WhatsAppForm.tsx), then WhatsApp opens with the message typed in.
 * Owner:   Navanish
 *
 * Why ask first: a tap alone has no phone number, and many people never press
 * Send in WhatsApp. With the details saved, the team can call everyone.
 *
 * What is saved, and when:
 *   1. The tap on the button: /whatsapp-taps/ (CRM and the Sheet's "WhatsApp
 *      taps" tab), with the click ID, keyword and city. A tap that stays
 *      "Tapped" is someone who closed the box.
 *   2. The details: /demo-requests/ as a "whatsapp" lead (see whatsapp.ts).
 *      The server links it to the tap by its ref.
 * Once filled in, every WhatsApp button opens the chat directly for the rest
 * of the visit.
 *
 * Tracking contract (GTM-NT4S9MZF): `whatsapp_form_open` when the box opens.
 * `contact_click` and `whatsapp_click` (the Google Ads conversion "WhatsApp
 * chat tap") only when WhatsApp itself opens.
 */

import { useEffect, useState, type ReactNode } from "react";
import type { Variant } from "./content";
import { pushDataLayer } from "./attribution";
import { DETAILS_EVENT, chatHref, logTap, openForm, plainHref, readDetails, trackChatOpen } from "./whatsapp";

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
  const [href, setHref] = useState(() => plainHref(variant));

  useEffect(() => {
    const update = () => setHref(chatHref(variant, readDetails()));
    update();
    window.addEventListener(DETAILS_EVENT, update);
    return () => window.removeEventListener(DETAILS_EVENT, update);
  }, [variant]);

  // A real link, so the button still works before the page's code has loaded.
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={(e) => {
        if (readDetails()) {
          trackChatOpen(button);
          return;
        }
        e.preventDefault();
        logTap(button, variant);
        pushDataLayer({ event: "whatsapp_form_open", contact_position: button });
        openForm(button);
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
