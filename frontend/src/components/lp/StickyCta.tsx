"use client";

/*
 * File:    frontend/src/components/lp/StickyCta.tsx
 * Purpose: Phone-only bar that keeps "Chat on WhatsApp" one tap away, with a
 *          small "Call back" next to it. Hidden while the hero or final
 *          actions are on screen, so the same buttons never show twice.
 * Owner:   Navanish
 */

import { useEffect, useState } from "react";
import type { Variant } from "./content";
import { OPEN_CALLBACK_EVENT } from "./Hero";
import { WhatsAppButton, WhatsAppIcon } from "./WhatsAppButton";

export function StickyCta({ variant }: { variant: Variant }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const blocks = ["hero-actions", "final-actions"].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (blocks.length === 0 || !("IntersectionObserver" in window)) {
      setShow(true);
      return;
    }
    const inView = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
        setShow(inView.size === 0);
      },
      { threshold: 0 }
    );
    blocks.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#e6dfd0] bg-[#fff] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-200 lg:hidden ${
        show ? "visible translate-y-0" : "invisible translate-y-full"
      }`}
    >
      <div className="mx-auto flex max-w-xl gap-2">
        <WhatsAppButton
          button="sticky"
          variant={variant}
          className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[17px] font-extrabold text-[#0F1419]"
        >
          <WhatsAppIcon />
          Chat on WhatsApp
        </WhatsAppButton>
        <a
          href="#hero-actions"
          onClick={() => window.dispatchEvent(new Event(OPEN_CALLBACK_EVENT))}
          className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] px-3 text-[15px] font-bold text-[#0F1419]"
        >
          Call back
        </a>
      </div>
    </div>
  );
}
