"use client";

import { useEffect, useRef, useState } from "react";
import type { Doc } from "@/lib/doc";
import { SAMPLE } from "@/lib/sample";
import { Preview } from "@/profile/Preview";

/** A small, still-running picture of a look, drawn only once it scrolls into view. */
export function Shot({ doc, handle }: { doc: Doc; handle: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const size = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1000));
    const view = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "150px" });
    size.observe(el);
    view.observe(el);
    return () => { size.disconnect(); view.disconnect(); };
  }, []);
  // Lens glass smears when it is shrunk, so small pictures use plain blur.
  const quiet = { ...doc, links: SAMPLE, card: { ...doc.card, glass: false }, show: { ...doc.show, share: false, views: false }, name: doc.name || handle, enter: { ...doc.enter, on: false, entrance: "none" as const }, audio: { ...doc.audio, tracks: [] } };
  return <span ref={ref} className="absolute inset-0" inert>{seen && scale > 0 && <Preview doc={quiet} info={{ handle, uid: 1, created: 0, views: 0, badges: [] }} style={{ transform: `scale(${scale})` }} />}</span>;
}
