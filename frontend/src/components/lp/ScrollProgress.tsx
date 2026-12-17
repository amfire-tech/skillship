"use client";

/*
 * File:    frontend/src/components/lp/ScrollProgress.tsx
 * Purpose: A thin orange bar under the top bar that fills as the reader
 *          scrolls, so they always see how far along they are. Also pushes
 *          `scroll_depth` at 25/50/75/100% for GA4.
 * Owner:   Navanish
 */

import { useEffect, useRef, useState } from "react";
import { pushDataLayer } from "./attribution";

export function ScrollProgress() {
  const [pct, setPct] = useState(0);
  const sent = useRef(new Set<number>());

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
        setPct(p);
        for (const mark of [25, 50, 75, 100]) {
          if (p >= mark && !sent.current.has(mark)) {
            sent.current.add(mark);
            pushDataLayer({ event: "scroll_depth", percent: mark });
          }
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="h-[3px] w-full bg-[#ffffff14]" aria-hidden>
      <div className="h-full bg-[#F39C32] transition-[width] duration-150" style={{ width: `${pct}%` }} />
    </div>
  );
}
