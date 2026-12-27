"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/client";
import { parseHandle } from "@/lib/doc";
import { Field, Key } from "./keys";

export function Claim() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [state, setState] = useState<{ for: string; free?: boolean; error?: string } | null>(null);

  useEffect(() => {
    if (!name) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const { free } = await api<{ free: boolean }>(`handle?q=${encodeURIComponent(name)}`);
        if (!stale) setState({ for: name, free });
      } catch (e) {
        if (!stale) setState({ for: name, error: (e as ApiError).message });
      }
    }, 350);
    return () => { stale = true; clearTimeout(timer); };
  }, [name]);

  const known = state?.for === name ? state : null;
  const error = known?.error ?? (known?.free === false ? "Someone already has that name." : undefined);
  function go(e: React.FormEvent) {
    e.preventDefault();
    try {
      const handle = parseHandle(name);
      if (known?.free !== false) router.push(`/signup?name=${encodeURIComponent(handle)}`);
    } catch (err) {
      setState({ for: name, error: (err as Error).message });
    }
  }
  return (
    <form className="claim" onSubmit={go} noValidate>
      <Field label="Pick your name" prefix="alrighty.cyou/" placeholder="yourname" value={name} maxLength={31}
        onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
        autoComplete="off" autoCapitalize="none" spellCheck={false}
        error={error} hint={known?.free ? "Nobody has it yet." : "Letters, numbers, - and _"} />
      <Key type="submit" tone="bright" className="claim-go">Claim it</Key>
    </form>
  );
}
