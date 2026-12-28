"use client";

import { useEffect, useState } from "react";
import { parseDoc, type Doc } from "@/lib/doc";
import { ProfileView, type Info } from "./ProfileView";

type Msg = { type: "alrighty"; doc: Doc; info: Info; quiet?: boolean };

/** A profile drawn from whatever the page around it sends. Used by the editor, the front page and templates. */
export function Frame() {
  const [msg, setMsg] = useState<Msg | null>(null);
  useEffect(() => {
    const get = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === "alrighty") setMsg({ ...e.data, doc: parseDoc(e.data.doc) }); };
    addEventListener("message", get);
    parent.postMessage({ type: "alrighty-ready" }, location.origin);
    return () => removeEventListener("message", get);
  }, []);
  return msg && <ProfileView mode="preview" doc={msg.doc} info={msg.info} />;
}
