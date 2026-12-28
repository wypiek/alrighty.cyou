"use client";

import Link from "next/link";
import { useState } from "react";
import { PIECES, type Piece } from "@/lib/doc";
import { call, message } from "@/lib/client";
import { SAMPLE } from "@/lib/sample";
import { Preview } from "@/profile/Preview";
import type { Template } from "@/server/store";
import { Mark } from "./Brand";

const WORDS: Record<Piece, string> = { layout: "Layout and card", background: "Background", colours: "Colours, name and glow", font: "Fonts", motion: "Cursor and enter screen", audio: "Music" };
const ALL = Object.keys(PIECES) as Piece[];

export function TemplateView({ t, signedIn }: { t: Template; signedIn: boolean }) {
  const [want, setWant] = useState<Piece[]>(ALL);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [look] = useState(() => ({ ...t.doc, name: t.doc.name || t.handle, links: SAMPLE }));
  const use = async () => {
    setBusy(true);
    setError("");
    try { await call("POST", "use", { id: t.id, pieces: want }); location.href = "/dash/edit/profile"; } catch (e) { setError(message(e)); setBusy(false); }
  };
  return (
    <div className="grid h-dvh grid-cols-1 grid-rows-[1fr_auto] lg:grid-cols-[1fr_350px] lg:grid-rows-1">
      <Preview className="size-full border-0" title={`Preview of ${t.name}`} doc={look} info={{ handle: t.handle, uid: 1, created: t.created, views: 0, badges: [] }} />
      <aside className="flex flex-col gap-5 overflow-y-auto p-7 max-lg:max-h-[46dvh]">
        <Link href="/templates" className="flex items-center gap-2.5 text-[15px] font-semibold"><Mark size={24} />All templates</Link>
        <div><h1 className="flared text-[38px]">{t.name}</h1><p className="mt-2 text-muted-foreground">by <Link className="text-foreground underline underline-offset-4" href={`/${t.handle}`}>{t.handle}</Link>, used {t.uses} {t.uses === 1 ? "time" : "times"}</p></div>
        <fieldset className="grid gap-3"><legend className="mb-3 font-semibold">What to take from it</legend>{ALL.map((p) => <label key={p} className="flex items-center gap-3 cursor-pointer"><input type="checkbox" className="size-[18px] accent-(--sun)" checked={want.includes(p)} onChange={(e) => setWant(e.target.checked ? [...want, p] : want.filter((x) => x !== p))} />{WORDS[p]}</label>)}</fieldset>
        <p className="text-sm leading-relaxed text-muted-foreground">This replaces those parts of your saved page. Your name, bio, links and widgets don’t change.</p>
        {error && <p className="err" role="alert">{error}</p>}
        {signedIn ? <button className="btn !h-12" data-main disabled={!want.length || busy} onClick={() => void use()}>{busy ? "Putting it on" : "Use on my page"}</button> : <Link className="btn !h-12" data-main href="/signup">Get a page to use this</Link>}
      </aside>
    </div>
  );
}
