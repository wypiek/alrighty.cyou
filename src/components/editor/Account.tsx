"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import type { Doc } from "@/lib/doc";
import { Field, Key, KeySwitch } from "../keys";
import type { Patch } from "./Editor";

export function Account({ handle, doc, patch }: { handle: string; doc: Doc; patch: Patch }) {
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  async function remove(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("account", "DELETE", { password });
      location.assign("/");
    } catch (err) {
      setError((err as Error).message);
    }
  }
  return (
    <section className="stack">
      <KeySwitch label="Page is live" hint={doc.published ? `Anyone can open alrighty.cyou/${handle}` : "Visitors see that the page is off"} on={doc.published} onChange={(published) => patch({ published })} />
      <div className="row">
        <a className="key" href="/api/account" download><span className="cap">Download my data</span></a>
        <Key onClick={() => api("logout", "POST").then(() => location.assign("/"), (e) => setError(e.message))}>Sign out</Key>
      </div>
      <h2>Delete my page</h2>
      <p className="note">Removes your page, picture and numbers for good, and frees up the name.</p>
      {asking ? (
        <form className="stack" onSubmit={remove}>
          <Field label="Your password, to be sure" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => { setPassword(e.target.value); setError(undefined); }} error={error} />
          <div className="row"><Key type="submit" tone="bright">Delete everything</Key><Key onClick={() => setAsking(false)}>Keep it</Key></div>
        </form>
      ) : (
        <div><Key onClick={() => setAsking(true)}>Delete my page</Key>{error && <p className="note note-bad" role="alert">{error}</p>}</div>
      )}
    </section>
  );
}
