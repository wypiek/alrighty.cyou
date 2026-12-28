"use client";

import { Copy, ExternalLink, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";
import type { Paste } from "@/server/store";
import { usePage } from "./context";

export function Pastes({ pastes }: { pastes: Paste[] }) {
  const { say, attempt } = usePage();
  const router = useRouter();
  const [cur, setCur] = useState({ id: "", title: "", body: "" });
  const save = () => attempt(async () => {
    const { paste } = await call<{ paste: Paste }>("POST", "paste", cur);
    setCur({ id: paste.id, title: paste.title, body: paste.body });
    await navigator.clipboard?.writeText(`${location.origin}/p/${paste.id}`).catch(() => {});
    say("Saved", "The link is on your clipboard.");
    router.refresh();
  });
  return (
    <div className="plain">
      <div className="plain-head"><h1 className="flared">Pastes</h1>{cur.id && <button className="btn" onClick={() => setCur({ id: "", title: "", body: "" })}>New paste</button>}</div>
      <p className="grp-note">Text and code with its own link. Anyone with the link can read it.</p>
      <div className="paste">
        <div className="grid gap-3">
          <input className="in" placeholder="Title" aria-label="Title" maxLength={100} value={cur.title} onChange={(e) => setCur({ ...cur, title: e.target.value })} />
          <textarea className="in font-mono !text-sm" rows={18} aria-label="Text" placeholder="Paste something" spellCheck={false} value={cur.body} onChange={(e) => setCur({ ...cur, body: e.target.value })} />
          <button className="btn justify-self-start" data-main disabled={!cur.body.trim()} onClick={() => void save()}>{cur.id ? "Save changes" : "Save and copy link"}</button>
        </div>
        <ul>
          {!pastes.length && <li className="grp-note">Saved pastes will be listed here.</li>}
          {pastes.map((p) => (
            <li key={p.id} data-on={p.id === cur.id || undefined}>
              <button onClick={() => setCur({ id: p.id, title: p.title, body: p.body })}><b>{p.title || "Untitled"}</b><small>{p.body.split("\n").length} lines, {p.views} {p.views === 1 ? "view" : "views"}</small></button>
              <button className="icon-btn" aria-label="Copy link" onClick={() => void navigator.clipboard?.writeText(`${location.origin}/p/${p.id}`).then(() => say("Link copied"))}><Copy size={15} /></button>
              <a className="icon-btn" aria-label="Open" href={`/p/${p.id}`} target="_blank"><ExternalLink size={15} /></a>
              <button className="icon-btn" aria-label="Delete" onClick={() => confirm("Delete this paste? Its link will stop working.") && void attempt(async () => { await call("DELETE", "paste/" + p.id); if (cur.id === p.id) setCur({ id: "", title: "", body: "" }); router.refresh(); })}><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
