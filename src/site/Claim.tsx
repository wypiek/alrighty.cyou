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
