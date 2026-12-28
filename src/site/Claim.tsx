"use client";

import { useEffect, useState } from "react";
import { call } from "@/lib/client";

/** Asks whether a name can be taken, once typing pauses. Null until the answer for this exact name is in. */
export function useFree(name: string) {
  const [state, setState] = useState<{ name: string; problem: string | null } | null>(null);
  useEffect(() => {
    if (!name) return setState(null);
    const t = setTimeout(() => call<{ problem: string | null }>("GET", "handle?h=" + encodeURIComponent(name)).then((r) => setState({ name, problem: r.problem }), () => setState(null)), 260);
    return () => clearTimeout(t);
  }, [name]);
  return state?.name === name ? state : null;
}

/** Pick-a-name box on the front page. */
export function Claim({ name, setName, go }: { name: string; setName: (s: string) => void; go: () => void }) {
  const free = useFree(name);
  return (
    <form className="claim" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <label htmlFor="claim">Pick your name</label>
      <div className="in"><span aria-hidden>alrighty.cyou/</span><input id="claim" value={name} placeholder="yourname" maxLength={24} onChange={(e) => setName(e.target.value.replace(/\s/g, ""))} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="claim-note" /></div>
      <button className="btn" data-main>Claim it</button>
      <p id="claim-note" className="note" data-bad={(name && free?.problem) || undefined} aria-live="polite">{name && free ? free.problem ?? "Nobody has it yet." : "Letters, numbers, - and _"}</p>
    </form>
  );
}
