"use client";

/*
 * File:    frontend/src/components/lp/VideoPlayer.tsx
 * Purpose: Click-to-play video for the ads landing page. Nothing downloads
 *          until the visitor taps play, so the page stays fast.
 * Owner:   Navanish
 */

import { useState } from "react";
import Image from "next/image";
import { pushDataLayer } from "./attribution";

export function VideoPlayer({
  src,
  poster,
  title,
  vertical = false,
}: {
  src: string;
  poster: string;
  title: string;
  vertical?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const ratio = vertical ? "aspect-[9/16]" : "aspect-video";

  if (playing) {
    return (
      // Captions should be burned into the file: most people watch muted.
      <video src={src} controls autoPlay playsInline className={`${ratio} w-full rounded-2xl bg-[#000]`} aria-label={title} />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setPlaying(true);
        pushDataLayer({ event: "video_play", video_title: title });
      }}
      className={`group relative block ${ratio} w-full overflow-hidden rounded-2xl bg-[#0F1419]`}
      aria-label={`Play video: ${title}`}
    >
      {poster && <Image src={poster} alt="" fill sizes="(min-width: 1024px) 400px, 80vw" className="object-cover opacity-90 transition-opacity group-hover:opacity-70" />}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F39C32] shadow-[0_10px_30px_rgba(0,0,0,0.4)] transition-transform group-hover:scale-105">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="#0F1419" aria-hidden>
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </span>
      <span className="absolute bottom-4 left-4 rounded-full bg-[#0F1419]/80 px-3 py-1 text-sm font-semibold text-[#fff]">{title}</span>
    </button>
  );
}
