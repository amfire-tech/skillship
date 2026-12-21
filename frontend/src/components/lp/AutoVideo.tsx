"use client";

/*
 * File:    frontend/src/components/lp/AutoVideo.tsx
 * Purpose: A video that plays by itself, with sound, while it is on screen.
 * Owner:   Navanish
 *
 * One video at a time: the one on screen plays; scroll to the next one and the
 * first stops while the next starts, also with sound. Two buttons: Mute, and
 * From start. Mute counts for the whole page until the visitor undoes it.
 *
 * Phones and computers block sound until the visitor touches the page (Chrome
 * and Safari rules; no website can switch that off). When that happens the
 * video starts muted (captions are burned in) with one big button, "Tap for
 * sound"; the whole video is the button. The first tap anywhere turns the sound on, from the start, and
 * unlocks the other videos too (Safari wants every video started by a touch).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { pushDataLayer } from "./attribution";

const ACTIVE_EVENT = "skillship:video-active";
const UNLOCK_EVENT = "skillship:video-unlock";

/** The visitor pressed Mute: every video on the page stays quiet. */
let pageMuted = false;

export function AutoVideo({
  src,
  poster,
  title,
  label,
  className = "",
  onMissing,
}: {
  src: string;
  poster: string;
  /** Name in the reports. */
  title: string;
  /** For screen readers. */
  label: string;
  /** Sets the shape. Match the file (9:16), so nothing is cut off. */
  className?: string;
  /** The file could not be loaded. */
  onMissing?: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const active = useRef(false);
  const reported = useRef(false);
  const [muted, setMuted] = useState(false);
  const [byVisitor, setByVisitor] = useState(false);
  const [ended, setEnded] = useState(false);

  /** Play with sound; if the browser says no, play muted. */
  const play = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.muted = pageMuted;
    setByVisitor(pageMuted);
    v.play().catch((e: DOMException) => {
      // Any other error means it was stopped again meanwhile: leave it.
      if (!active.current || e.name !== "NotAllowedError") return;
      v.muted = true;
      void v.play().catch(() => undefined);
    });
  }, []);

  /** From a tap: sound on, from the start unless `carryOn`. */
  const soundOn = useCallback(
    (how: string, carryOn = false) => {
      const v = video.current;
      if (!v) return;
      pageMuted = false;
      if (!carryOn) v.currentTime = 0;
      setEnded(false);
      play();
      window.dispatchEvent(new CustomEvent(UNLOCK_EVENT, { detail: title }));
      pushDataLayer({ event: "video_play", video_title: title, video_sound: how });
    },
    [play, title]
  );

  // Play while on screen, stop when it leaves or another video takes over.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const start = () => {
      if (active.current) return;
      active.current = true;
      window.dispatchEvent(new CustomEvent(ACTIVE_EVENT, { detail: title }));
      if (!v.ended) play();
    };
    const stop = () => {
      active.current = false;
      v.pause();
    };
    const onActive = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== title) stop();
    };
    const onUnlock = (e: Event) => {
      if ((e as CustomEvent<string>).detail === title || active.current || v.ended) return;
      v.muted = false;
      void v.play().catch(() => undefined);
      v.pause();
    };
    // WhatsApp or another tab in front: no sound from behind.
    const onVisibility = () => {
      if (!active.current) return;
      if (document.hidden) v.pause();
      else if (!v.ended) play();
    };
    window.addEventListener(ACTIVE_EVENT, onActive);
    window.addEventListener(UNLOCK_EVENT, onUnlock);
    document.addEventListener("visibilitychange", onVisibility);
    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= 0.5) start();
          else if (entry.intersectionRatio < 0.25) stop();
        },
        { threshold: [0, 0.25, 0.5, 0.75, 1] }
      );
      io.observe(v);
    } else start();
    return () => {
      io?.disconnect();
      window.removeEventListener(ACTIVE_EVENT, onActive);
      window.removeEventListener(UNLOCK_EVENT, onUnlock);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [src, title, play]);

  // The first tap on an empty part of the page turns the sound on. `pointerup`
  // does not fire after a scroll, and buttons, links and fields keep their job.
  useEffect(() => {
    const onTap = (e: PointerEvent) => {
      const v = video.current;
      if (!v || !active.current || !v.muted || pageMuted || v.paused) return;
      if ((e.target as Element | null)?.closest("a,button,input,label,summary,form")) return;
      soundOn("first tap");
    };
    window.addEventListener("pointerup", onTap);
    return () => window.removeEventListener("pointerup", onTap);
  }, [soundOn]);

  const small = "whitespace-nowrap rounded-full bg-[#0F1419]/85 px-3 py-2 text-[13px] font-bold text-[#fff]";

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl bg-[#000] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ${className}`}>
      <video
        ref={video}
        src={src}
        poster={poster}
        loop={muted}
        playsInline
        preload="auto"
        className="h-full w-full object-cover"
        aria-label={label}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        onEnded={() => setEnded(true)}
        onError={onMissing}
        onPlaying={(e) => {
          if (reported.current) return;
          reported.current = true;
          pushDataLayer({ event: "video_autoplay", video_title: title, video_sound: e.currentTarget.muted ? "off" : "on" });
        }}
      />
      {ended ? (
        <button
          type="button"
          onClick={() => soundOn("watch again")}
          className="absolute inset-0 flex items-end justify-center bg-[#0F1419]/20 pb-4"
        >
          <span className="rounded-full bg-[#0F1419]/90 px-5 py-2.5 text-[16px] font-bold text-[#fff]">↻ Watch again</span>
        </button>
      ) : muted && !byVisitor ? (
        <button
          type="button"
          onClick={() => soundOn("button")}
          className="absolute inset-0 flex items-end p-2.5 sm:p-4"
        >
          {/* Below the captions (they end at about 70% of the height), so both can be read. */}
          <span className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#fff] px-2 py-3.5 text-[17px] font-extrabold leading-none text-[#0F1419] shadow-[0_10px_30px_rgba(0,0,0,0.55)] sm:gap-3 sm:py-5 sm:text-[24px]">
            <span aria-hidden="true" className="text-[24px] leading-none motion-safe:animate-pulse sm:text-[32px]">🔊</span>
            Tap for sound
          </span>
        </button>
      ) : (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (muted) return soundOn("unmute", true);
              pageMuted = true;
              setByVisitor(true);
              if (video.current) video.current.muted = true;
            }}
            className={small}
          >
            {muted ? "🔊 Sound on" : "🔇 Mute"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (video.current) video.current.currentTime = 0;
              play();
            }}
            className={small}
          >
            ↻ From start
          </button>
        </div>
      )}
    </div>
  );
}
