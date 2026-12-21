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
import { OFFER, PRICE, VIDEOS, type Variant } from "./content";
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
 * The whole banner is a button: one tap opens WhatsApp with the message ready.
 */
export function OfferBanner({ variant, position, className = "" }: { variant: Variant; position: string; className?: string }) {
  const ctx = useAdContext();
  const offer = ctx.gujarat ? OFFER.gujarat : OFFER.other;
  return (
    <WhatsAppButton
      button={position}
      variant={variant}
      className={`flex min-h-[80px] w-full max-w-[560px] items-center gap-3 rounded-2xl bg-[#F39C32] px-3.5 py-2.5 text-[#0F1419] shadow-[0_12px_30px_-12px_rgba(243,156,50,0.8)] transition-[background-color,transform] hover:bg-[#ffab42] active:scale-[0.98] sm:min-h-[104px] sm:gap-4 sm:px-6 ${className}`}
    >
      {offer.big && (
        <span className="[font-family:var(--lp-display)] text-[42px] font-black leading-none tracking-[-0.03em] sm:text-[68px]">{offer.big}</span>
      )}
      <span className="min-w-0 flex-1 [font-family:var(--lp-display)] font-extrabold leading-[1.1] tracking-[-0.02em]">
        <span className={`block ${offer.big ? "text-[18px] sm:text-[28px]" : "text-[22px] sm:text-[34px]"}`}>{offer.rest}</span>
        <span className="mt-1 block text-[13px] font-bold tracking-normal sm:text-[17px]">{ctx.city ? `In ${ctx.city}. ` : ""}Tap to WhatsApp us</span>
      </span>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#25D366] sm:h-14 sm:w-14">
        <WhatsAppIcon className="h-6 w-6 sm:h-8 sm:w-8" />
      </span>
    </WhatsAppButton>
  );
}

/** "Plans from ₹99 per student a month": a card beside the video on phones, one line on computers. */
export function PriceTag({ stacked = false, dark = true, className = "" }: { stacked?: boolean; dark?: boolean; className?: string }) {
  const small = `font-bold leading-tight ${dark ? "text-[#f4f1ea]" : "text-[#0F1419]"}`;
  const big = `[font-family:var(--lp-display)] font-black leading-none tracking-[-0.04em] ${dark ? "text-[#F39C32]" : "text-[#a35c10]"}`;
  if (stacked)
    return (
      <p className={`rounded-2xl border-2 border-[#F39C32] bg-[#F39C32]/10 px-2 py-3 text-center ${className}`}>
        <span className={`block text-[14px] ${small}`}>{PRICE.before}</span>
        <span className={`my-1 block text-[44px] ${big}`}>{PRICE.big}</span>
        <span className={`block text-[14px] ${small}`}>{PRICE.after}</span>
      </p>
    );
  return (
    <p className={`inline-flex items-center gap-3 rounded-2xl border-2 px-5 py-2.5 ${dark ? "border-[#F39C32] bg-[#F39C32]/10" : "border-[#a35c10]/40 bg-[#fff]"} ${className}`}>
      <span className={`text-[17px] sm:text-[19px] ${small}`}>{PRICE.before}</span>
      <span className={`text-[44px] sm:text-[52px] ${big}`}>{PRICE.big}</span>
      <span className={`max-w-[7em] text-[17px] sm:text-[19px] ${small}`}>{PRICE.after}</span>
    </p>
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
  if (!ctx.ready) return <Poster src={VIDEOS.founder.other.poster} className="aspect-[9/16]" />;
  if (missing || ctx.noFounderVideo) return <TourVideo sound />;
  const v = ctx.gujarat ? VIDEOS.founder.gujarat : VIDEOS.founder.other;
  return (
    <AutoVideo
      src={v.src}
      poster={v.poster}
      title="Founder 49s"
      label="Skillship's founder explains the lab for your school, in Hindi, 49 seconds"
      sound
      className="aspect-[9/16]"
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
