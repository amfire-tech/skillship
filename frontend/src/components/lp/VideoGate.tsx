"use client";

/*
 * File:    frontend/src/components/lp/VideoGate.tsx
 * Purpose: Shows the landing-page video only once its file is really on the
 *          server. The video is not in git or the Docker image: it is copied
 *          to the VPS (/root/skillship-downloads/lp/) and nginx serves it at
 *          /media-lp/. One small HEAD request per visit checks it is there,
 *          so the section turns on by itself after the upload, no redeploy.
 *          Locally, put the file in frontend/public/media-lp/ (gitignored).
 * Owner:   Navanish
 */

import { useEffect, useState, type ReactNode } from "react";

const checks = new Map<string, Promise<boolean>>();

function isOnServer(src: string) {
  let check = checks.get(src);
  if (!check) {
    check = fetch(src, { method: "HEAD" })
      .then((r) => r.ok && (r.headers.get("content-type") ?? "").startsWith("video/"))
      .catch(() => false);
    checks.set(src, check);
  }
  return check;
}

/**
 * Renders children once the video file answers.
 * `reserve` keeps the space (invisible) meanwhile, for items on the first
 * screen, so nothing jumps when the video turns on.
 */
export function VideoGate({ src, reserve = false, children }: { src: string; reserve?: boolean; children: ReactNode }) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let alive = true;
    isOnServer(src).then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, [src]);

  if (ok) return <>{children}</>;
  if (reserve) return <div className="invisible" aria-hidden>{children}</div>;
  return null;
}
