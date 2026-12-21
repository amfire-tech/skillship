"use client";

/*
 * File:    frontend/src/components/lp/Hero.tsx
 * Purpose: The first screen's moving parts: the offer for the visitor's city,
 *          the founder video (plays at once, see AutoVideo.tsx), and the two
 *          actions: "Chat on WhatsApp" and "Prefer a call back?".
 * Owner:   Navanish
 *
 * A principal on a phone sees, in this order: what they searched (the
 * headline, server-rendered), the offer for their city, the founder speaking,
 * then one obvious tap. The page HTML is static, so the
 * city is read after mount; until then the generic offer shows.
 */

import { useEffect, useState } from "react";
import { OFFER, VIDEOS, type Variant } from "./content";
import { pushDataLayer } from "./attribution";
import { AutoVideo } from "./AutoVideo";
import { useAdContext } from "./useAdContext";
import { WhatsAppButton, WhatsAppIcon } from "./WhatsAppButton";
import { CallbackForm } from "./CallbackForm";

export const OPEN_CALLBACK_EVENT = "skillship:open-callback";

/**
 * The offer, as big as the headline: FREE demo in Ahmedabad, Surat and
 * Vadodara, "Get a demo at your school" everywhere else. The city comes from
 * the ad click. The height is fixed, so nothing jumps when the city is known.
 */
export function OfferBanner({ className = "" }: { className?: string }) {
  const ctx = useAdContext();
  const offer = ctx.gujarat ? OFFER.gujarat : OFFER.other;
  return (
    <div
      className={`flex min-h-[76px] w-full max-w-[560px] items-center gap-3 rounded-2xl bg-[#F39C32] px-4 py-2.5 text-[#0F1419] shadow-[0_12px_30px_-12px_rgba(243,156,50,0.8)] sm:min-h-[104px] sm:gap-4 sm:px-6 ${className}`}
    >
      {offer.big && (
        <span className="[font-family:var(--lp-display)] text-[46px] font-black leading-none tracking-[-0.03em] sm:text-[68px]">{offer.big}</span>
      )}
      <p className="[font-family:var(--lp-display)] font-extrabold leading-[1.1] tracking-[-0.02em]">
        <span className={`block ${offer.big ? "text-[20px] sm:text-[28px]" : "text-[23px] sm:text-[34px]"}`}>{offer.rest}</span>
        {ctx.city && <span className="mt-1 block text-[14px] font-bold tracking-normal sm:text-[17px]">For schools in {ctx.city}</span>}
      </p>
    </div>
  );
}

function TourVideo({ sound = false, className = "aspect-[9/16]" }: { sound?: boolean; className?: string }) {
  const ctx = useAdContext();
  const v = ctx.gujarat ? VIDEOS.tour.gujarat : VIDEOS.tour.other;
  if (!ctx.ready) return <Poster src={VIDEOS.tour.other.poster} className={className} />;
  return (
    <AutoVideo key={v.src} src={v.src} poster={v.poster} title="Lab tour 32s" label="A 32-second tour of a Skillship lab in a school" sound={sound} className={className} />
  );
}

/** Same size before the city is known, so nothing jumps. */
function Poster({ src, className }: { src: string; className: string }) {
  return (
    <div className={`w-full overflow-hidden rounded-2xl bg-[#000] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
    </div>
  );
}

/**
 * First video on the page: the founder, with sound when the browser allows it.
 * In Bengaluru and Hyderabad (the video is in Hindi), and if the file can't
 * be loaded, the lab tour takes its place.
 */
export function HeroVideo() {
  const ctx = useAdContext();
  const [missing, setMissing] = useState(false);
  if (!ctx.ready) return <Poster src={VIDEOS.founder.other.poster} className="aspect-[4/5]" />;
  if (missing) return <TourVideo sound className="aspect-[4/5]" />;
  const founder = !ctx.noFounderVideo;
  const v = !founder ? VIDEOS.tourTop : ctx.gujarat ? VIDEOS.founder.gujarat : VIDEOS.founder.other;
  return (
    <AutoVideo
      src={v.src}
      poster={v.poster}
      title={founder ? "Founder 49s" : "Lab tour 32s (top)"}
      label={founder ? "Skillship's founder explains the lab for your school, in Hindi, 49 seconds" : "A 32-second tour of a Skillship lab in a school"}
      sound
      className="aspect-[4/5]"
      onMissing={() => setMissing(true)}
    />
  );
}

/** Second video, further down: the lab tour, muted until tapped. */
export function LabTourVideo() {
  return <TourVideo />;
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
    if (params.get("cb") === "1") {
      setOpen(true);
      window.setTimeout(() => document.getElementById(`${position}-callback`)?.scrollIntoView({ block: "start" }), 300);
    }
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

/** Hidden in Bengaluru and Hyderabad, where the lab tour is already on top. */
export function HideInSouth({ children }: { children: React.ReactNode }) {
  const ctx = useAdContext();
  if (ctx.noFounderVideo) return null;
  return <>{children}</>;
}
