"use client";

/*
 * File:    frontend/src/components/lp/StickyCta.tsx
 * Purpose: Phone-only bar that keeps "Book a demo" and WhatsApp one tap away
 *          while neither form is on screen.
 * Owner:   Navanish
 */

import { useEffect, useState } from "react";
import { ContactLink } from "./ContactLink";

export function StickyCta({ variant }: { variant: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Hidden while either form is on screen, so it never covers the form.
    const forms = ["book", "book-final"].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (forms.length === 0 || !("IntersectionObserver" in window)) return;
    const inView = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
        setShow(inView.size === 0);
      },
      { threshold: 0 }
    );
    forms.forEach((f) => io.observe(f));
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
          position="sticky_bar"
          variant={variant}
          className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] px-5 font-bold text-[#0F1419]"
        >
          WhatsApp
        </ContactLink>
      </div>
    </div>
  );
}
