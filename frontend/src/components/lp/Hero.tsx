"use client";

/*
 * File:    frontend/src/components/lp/Hero.tsx
 * Purpose: The first screen's moving parts: the offer for the visitor's city,
 *          the 32-second lab tour (plays at once, muted, with captions), and
 *          the two actions: "Chat on WhatsApp" and "Prefer a call back?".
 * Owner:   Navanish
 *
 * A principal on a phone sees, in this order: what they searched (the
 * headline, server-rendered), the offer for their city, a short video that
 * proves it is real, then one obvious tap. The page HTML is static, so the
 * city is read after mount; until then the generic offer shows.
 */

import { useEffect, useRef, useState } from "react";
import { OFFER, VIDEOS, type Variant } from "./content";
import { pushDataLayer } from "./attribution";
import { useAdContext } from "./useAdContext";
import { WhatsAppButton, WhatsAppIcon } from "./WhatsAppButton";
import { CallbackForm } from "./CallbackForm";

export const OPEN_CALLBACK_EVENT = "skillship:open-callback";

export function OfferPill({ className = "" }: { className?: string }) {
  const ctx = useAdContext();
  const offer = ctx.gujarat ? OFFER.gujarat : OFFER.other;
  return (
    <p className={`inline-flex items-center gap-2 rounded-full bg-[#F39C32] px-4 py-2 text-[15px] font-extrabold text-[#0F1419] ${className}`}>
      <span className="h-2 w-2 rounded-full bg-[#0F1419]" aria-hidden />
      {offer.pill}
      {ctx.city && <span className="font-semibold">· {ctx.city === "New Delhi" ? "Delhi" : ctx.city}</span>}
    </p>
  );
}

export function TourVideo({ className = "" }: { className?: string }) {
  const ctx = useAdContext();
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const tour = ctx.gujarat ? VIDEOS.tour.gujarat : VIDEOS.tour.other;

  return (
    <div className={`relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-[#000] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ${className}`}>
      {ctx.ready ? (
        <video
          ref={video}
          key={tour.src}
          src={tour.src}
          poster={tour.poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="h-full w-full object-cover"
          aria-label="A 32-second tour of a Skillship lab in a school"
          onPlaying={() => pushDataLayer({ event: "video_autoplay", video_title: "Lab tour 32s" })}
        />
      ) : (
        // Same size before the city is known, so nothing jumps.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={VIDEOS.tour.other.poster} alt="" className="h-full w-full object-cover" />
      )}
      <button
        type="button"
        onClick={() => {
          const v = video.current;
          if (!v) return;
          v.muted = !v.muted;
          setMuted(v.muted);
          if (!v.muted) {
            v.currentTime = 0;
            void v.play();
            pushDataLayer({ event: "video_play", video_title: "Lab tour 32s (sound on)" });
          }
        }}
        className="absolute bottom-3 right-3 rounded-full bg-[#0F1419]/85 px-3 py-1.5 text-[13px] font-bold text-[#fff]"
      >
        {muted ? "🔊 Tap for sound" : "🔇 Mute"}
      </button>
    </div>
  );
}

const WA_BUTTON =
  "flex h-[60px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[19px] font-extrabold text-[#0F1419] shadow-[0_10px_24px_-10px_rgba(37,211,102,0.9)] transition-colors hover:bg-[#1ebe5a]";

/** "Chat on WhatsApp", then "Prefer a call back?" which opens the short form. */
export function HeroActions({ variant, position, dark = true }: { variant: Variant; position: string; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [glow, setGlow] = useState(false);

  useEffect(() => {
    if (position !== "hero") return;
    const params = new URLSearchParams(window.location.search);
    // The "Prefer a call back?" sitelink (?cb=1): open the short form.
    if (params.get("cb") === "1") setOpen(true);
    // The "Chat on WhatsApp" sitelink (?wa=1): light up the WhatsApp button.
    if (params.get("wa") === "1") {
      setGlow(true);
      const t = window.setTimeout(() => setGlow(false), 4000);
      return () => window.clearTimeout(t);
    }
  }, [position]);

  useEffect(() => {
    if (position !== "hero") return;
    const onOpen = () => {
      setOpen(true);
      window.setTimeout(() => document.getElementById(`${position}-cb-role`)?.focus({ preventScroll: true }), 400);
    };
    window.addEventListener(OPEN_CALLBACK_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CALLBACK_EVENT, onOpen);
  }, [position]);

  return (
    <div id={`${position}-actions`} className="scroll-mt-20">
      <WhatsAppButton button={position} variant={variant} className={`${WA_BUTTON} ${glow ? "ring-4 ring-[#25D366]/60" : ""}`}>
        <WhatsAppIcon className="h-6 w-6" />
        Chat on WhatsApp
      </WhatsAppButton>
      <p className={`mt-2 text-center text-[14px] ${dark ? "text-[#a8b0b8]" : "text-[#4A5560]"}`}>
        Opens WhatsApp with a message ready. Just tap Send.
      </p>
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            pushDataLayer({ event: "callback_open", contact_position: position });
          }}
          className={`mx-auto mt-3 block text-[16px] font-bold underline underline-offset-4 ${dark ? "text-[#f4f1ea]" : "text-[#0F1419]"}`}
        >
          Prefer a call back?
        </button>
      ) : (
        <div id={`${position}-callback`} className="mt-4 scroll-mt-20">
          <CallbackForm variant={variant} idPrefix={`${position}-cb`} />
        </div>
      )}
    </div>
  );
}

/** Children hidden in Bengaluru and Hyderabad (the founder video is in Hindi). */
export function HideInSouth({ children }: { children: React.ReactNode }) {
  const ctx = useAdContext();
  if (ctx.noFounderVideo) return null;
  return <>{children}</>;
}
