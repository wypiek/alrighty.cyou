"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { call, message } from "@/lib/client";
import { useFree } from "./Claim";

type Kind = "signup" | "login" | "recover";
const WORDS = {
  signup: { title: "Get your page", go: "Create my page" },
  login: { title: "Sign in", go: "Sign in" },
  recover: { title: "Get back in", go: "Set new password" },
};

export function AuthForm({ kind, name: first = "", next = "/dash/edit/profile" }: { kind: Kind; name?: string; next?: string }) {
  const [name, setName] = useState(first);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  const [saved, setSaved] = useState<{ code: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const free = useFree(kind === "signup" ? name : "");
  const go = () => { router.push(next); router.refresh(); };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const r = await call<{ needsCode?: boolean; code?: string }>("POST", kind, f);
      if (r.needsCode) return setNeedsCode(true);
      if (r.code) return setSaved({ code: r.code });
      go();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (saved)
    return (
      <div className="grid gap-5">
        <h1 className="flared text-[40px]">Keep this safe</h1>
        <p className="text-muted-foreground leading-relaxed">This is your recovery code. We don’t ask for an email, so it’s the only way back in if you forget your password. We can’t show it again.</p>
        <button type="button" className="in !h-auto !py-5 text-center text-[21px] font-semibold tracking-wide" onClick={() => navigator.clipboard?.writeText(saved.code).then(() => setCopied(true))} aria-label="Copy the recovery code">{saved.code}</button>
        <div className="flex gap-3">
          <button className="btn" type="button" onClick={() => navigator.clipboard?.writeText(saved.code).then(() => setCopied(true))}>{copied ? "Copied" : "Copy code"}</button>
          <button className="btn grow" data-main type="button" onClick={go}>I’ve saved it</button>
        </div>
      </div>
    );

  return (
    <div className="grid gap-7">
      <h1 className="flared text-[44px]">{WORDS[kind].title}</h1>
      <form onSubmit={submit}>
        <label>Name
          <input className="in" name="handle" value={name} onChange={(e) => setName(e.target.value.trim())} autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={24} autoFocus={!first} />
          {kind === "signup" && <span className="text-[13.5px] font-normal text-muted-foreground" aria-live="polite">{name && free?.problem ? free.problem : `alrighty.cyou/${name || "yourname"}`}</span>}
        </label>
        {kind === "recover" && <label>Recovery code<input className="in" name="code" placeholder="abcd-efgh-jkmn-pqrs" autoComplete="off" autoCapitalize="none" required /></label>}
        <label>{kind === "recover" ? "New password" : "Password"}
          <input className="in" type="password" name="password" autoComplete={kind === "login" ? "current-password" : "new-password"} minLength={kind === "login" ? undefined : 8} required autoFocus={!!first} />
          {kind !== "login" && <span className="text-[13.5px] font-normal text-muted-foreground">8 characters or more</span>}
        </label>
        {needsCode && <label>Code from your authenticator app<input className="in" name="code" inputMode="text" autoComplete="one-time-code" autoFocus required /></label>}
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn !h-12 !text-base" data-main disabled={busy}>{busy ? "One moment" : WORDS[kind].go}</button>
      </form>
      <p className="text-[14.5px] text-muted-foreground flex flex-wrap gap-x-5 gap-y-2 [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
        {kind !== "login" && <span>Already have a page? <Link href="/login">Sign in</Link></span>}
        {kind === "login" && <><span>New here? <Link href="/signup">Get a page</Link></span><Link href="/recover">Forgot your password?</Link></>}
      </p>
    </div>
  );
}
