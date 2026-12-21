"use client";

/*
 * File:    frontend/src/components/lp/AutoVideo.tsx
 * Purpose: A video that starts by itself, with sound whenever the browser
 *          allows it.
 * Owner:   Navanish
 *
 * Phones block sound until the visitor touches the page (Chrome and Safari
 * autoplay rules; no website can switch that off). So with `sound`:
 *   1. it tries to start with sound;
 *   2. if the browser says no, it starts muted (captions are burned in) with a
 *      large "Tap for sound" button;
 *   3. the first tap on any empty part of the page turns the sound on and
 *      starts the video again, so the opening line is heard.
 * After that there is a Mute button. It pauses when scrolled off the screen,
 * and only one video on the page has sound at a time.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { pushDataLayer } from "./attribution";

const SOUND_EVENT = "skillship:video-sound";

export function AutoVideo({
  src,
  poster,
  title,
  label,
  sound = false,
  className = "",
  onMissing,
}: {
  src: string;
  poster: string;
  /** Name in the reports. */
  title: string;
  /** For screen readers. */
  label: string;
  sound?: boolean;
  /** Sets the shape. Match the file (9:16), so nothing is cut off. */
  className?: string;
  /** The file could not be loaded. */
  onMissing?: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const mutedByVisitor = useRef(false);
  const reported = useRef(false);
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);

  const playMuted = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true;
    void v.play().catch(() => undefined);
  }, []);

  const soundOn = useCallback(
    (how: string) => {
      const v = video.current;
      if (!v) return;
      mutedByVisitor.current = false;
      v.muted = false;
      v.currentTime = 0;
      setEnded(false);
      v.play()
        .then(() => {
          window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: title }));
          pushDataLayer({ event: "video_play", video_title: title, video_sound: how });
        })
        .catch(playMuted);
    },
    [playMuted, title]
  );

  // Start: with sound if allowed, else muted.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let alive = true;
    v.muted = !sound;
    v.play()
      .then(() => {
        if (!alive) return;
        setMuted(v.muted);
        if (!v.muted) window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: title }));
      })
      .catch(() => {
        if (alive) playMuted();
      });
    return () => {
      alive = false;
    };
  }, [src, sound, title, playMuted]);

  // The first tap on an empty part of the page turns the sound on. `pointerup`
  // does not fire after a scroll, and buttons, links and fields keep their job.
  useEffect(() => {
    if (!sound) return;
    const onTap = (e: PointerEvent) => {
      const v = video.current;
      if (!v || !v.muted || mutedByVisitor.current || v.paused) return;
      if ((e.target as Element | null)?.closest("a,button,input,label,summary,form")) return;
      soundOn("first tap");
    };
    window.addEventListener("pointerup", onTap);
    return () => window.removeEventListener("pointerup", onTap);
  }, [sound, soundOn]);

  // Another video got the sound: mute this one.
  useEffect(() => {
    const onSound = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== title && video.current) video.current.muted = true;
    };
    window.addEventListener(SOUND_EVENT, onSound);
    return () => window.removeEventListener(SOUND_EVENT, onSound);
  }, [title]);

  // Pause off screen, carry on when it is back.
  useEffect(() => {
    const v = video.current;
    if (!v || !("IntersectionObserver" in window)) return;
    let left = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          left = true;
          v.pause();
        } else if (left && !v.ended) {
          left = false;
          v.play().catch(playMuted);
        }
      },
      { threshold: 0.25 }
    );
    io.observe(v);
    return () => io.disconnect();
  }, [src, playMuted]);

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
      ) : muted ? (
        <button type="button" onClick={() => soundOn("button")} className="absolute inset-0 flex items-end justify-center p-3">
          <span
            className={`rounded-full bg-[#fff] font-extrabold text-[#0F1419] shadow-[0_6px_20px_rgba(0,0,0,0.45)] ${
              sound ? "px-4 py-2.5 text-[15px] motion-safe:animate-pulse" : "px-3 py-1.5 text-[13px]"
            }`}
          >
            🔊 Tap for sound
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            mutedByVisitor.current = true;
            if (video.current) video.current.muted = true;
          }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0F1419]/85 px-4 py-2 text-[14px] font-bold text-[#fff]"
        >
          🔇 Mute
        </button>
      )}
    </div>
  );
}
