"use client";
import { useRef, useState } from "react";
import { api } from "@/lib/client";
import { LIMITS, type Contact, type Doc } from "@/lib/doc";
import { Field, Key } from "../keys";
import type { Patch } from "./Editor";

/** Crops to a square and shrinks in the browser, which also drops location data from photos. */
async function square(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => { throw new Error("That file isn't a picture we can read."); });
  const side = Math.min(image.width, image.height);
  const canvas = Object.assign(document.createElement("canvas"), { width: 416, height: 416 });
  const paint = canvas.getContext("2d")!;
  paint.imageSmoothingQuality = "high";
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, 416, 416);
  paint.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 416, 416);
  return new Promise((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("That picture didn't work."))), "image/jpeg", 0.88));
}

export function Profile({ doc, patch, errorAt, avatar, onAvatar }: {
  doc: Doc; patch: Patch; errorAt: (f: string) => string | undefined; avatar: string | null; onAvatar: (tag: string | null) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const contact = (change: Partial<Contact>) => patch((d) => ({ contact: { ...d.contact, ...change } }));

  async function run(work: () => Promise<string | null>) {
    setBusy(true);
    setError(undefined);
    try { onAvatar(await work()); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <section className="stack">
      <div className="picture">
        {avatar && <span className="portrait"><img src={avatar} alt="Your picture" width={104} height={104} /></span>}
        <div>
          <div className="row">
            <input ref={file} type="file" accept="image/*" hidden onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = "";
              if (picked) run(async () => (await api<{ avatar: string }>("avatar", "PUT", await square(picked))).avatar);
            }} />
            <Key small disabled={busy} onClick={() => file.current?.click()}>{busy ? "Uploading" : avatar ? "Change picture" : "Add a picture"}</Key>
            {avatar && <Key small disabled={busy} onClick={() => run(async () => { await api("avatar", "DELETE"); return null; })}>Remove</Key>}
          </div>
          {error && <p className="note note-bad" role="alert">{error}</p>}
        </div>
      </div>
      <Field label="Name" value={doc.name} maxLength={LIMITS.name} onChange={(e) => patch({ name: e.target.value })} error={errorAt("name")} />
      <Field label="About you" multiline rows={3} value={doc.bio} maxLength={LIMITS.bio} onChange={(e) => patch({ bio: (e.target as unknown as HTMLTextAreaElement).value })} error={errorAt("bio")} />
      <h2>Contact card</h2>
      <p className="note">Fill in an email or a number and your page gets a “Save contact” key. Anyone with your link can see what you put here.</p>
      <Field label="Email" type="email" value={doc.contact.email} onChange={(e) => contact({ email: e.target.value })} error={errorAt("contact.email")} />
      <Field label="Phone" type="tel" value={doc.contact.phone} onChange={(e) => contact({ phone: e.target.value })} error={errorAt("contact.phone")} />
      <Field label="Company or project" value={doc.contact.org} maxLength={80} onChange={(e) => contact({ org: e.target.value })} error={errorAt("contact.org")} />
    </section>
  );
}
