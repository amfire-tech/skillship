"use client";

/*
 * File:    frontend/src/components/lp/StickyCta.tsx
 * Purpose: Phone-only bar that keeps "Book a demo" and "Call" one tap away
 *          once the form at the top has scrolled out of view.
 * Owner:   Navanish
 */

import { useEffect, useState } from "react";
import { ContactLink } from "./ContactLink";

export function StickyCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const form = document.getElementById("book");
    if (!form || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { threshold: 0 });
    io.observe(form);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#e6dfd0] bg-[#fff] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-200 lg:hidden ${
        show ? "visible translate-y-0" : "invisible translate-y-full"
      }`}
    >
      <div className="mx-auto flex max-w-xl gap-3">
        <a
          href="#book"
          className="flex h-[52px] flex-1 items-center justify-center rounded-xl bg-[#F39C32] text-[17px] font-extrabold text-[#0F1419]"
        >
          Book a demo
        </a>
        <ContactLink
          method="call"
          position="sticky_bar"
          className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] px-5 font-bold text-[#0F1419]"
        >
          Call
        </ContactLink>
      </div>
    </div>
  );
}
