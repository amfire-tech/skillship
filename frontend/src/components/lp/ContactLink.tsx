"use client";

/*
 * File:    frontend/src/components/lp/ContactLink.tsx
 * Purpose: Call / WhatsApp links on the ads landing page that also tell GA4
 *          (via the dataLayer) that someone chose to call or message us.
 * Owner:   Navanish
 */

import type { ReactNode } from "react";
import { CONTACT } from "./content";
import { pushDataLayer } from "./attribution";

export function ContactLink({
  method,
  position,
  className,
  children,
}: {
  method: "call" | "whatsapp";
  position: string;
  className?: string;
  children: ReactNode;
}) {
  const isWa = method === "whatsapp";
  return (
    <a
      href={isWa ? CONTACT.whatsappHref : CONTACT.phoneHref}
      {...(isWa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={() => pushDataLayer({ event: "contact_click", contact_method: method, contact_position: position })}
      className={className}
    >
      {children}
    </a>
  );
}
