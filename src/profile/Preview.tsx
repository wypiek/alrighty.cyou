"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Doc } from "@/lib/doc";
import type { Info } from "./ProfileView";

export function Preview({ doc, info, className, style, title = "Preview of the page" }: { doc: Doc; info: Info; className?: string; style?: CSSProperties; title?: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const now = useRef({ doc, info });
  now.current = { doc, info };
  const send = useRef(() => ref.current?.contentWindow?.postMessage({ type: "alrighty", ...now.current }, location.origin));
  useEffect(() => {
    const get = (e: MessageEvent) => { if (e.source === ref.current?.contentWindow && e.data?.type === "alrighty-ready") send.current(); };
    addEventListener("message", get);
    return () => removeEventListener("message", get);
  }, []);
  useEffect(() => { const f = requestAnimationFrame(() => send.current()); return () => cancelAnimationFrame(f); }, [doc, info]);
  return <iframe ref={ref} src="/frame" className={className} style={style} title={title} />;
}
