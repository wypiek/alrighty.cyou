"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { call, message } from "@/lib/client";
import { useFree } from "./Claim";

type Kind = "signup" | "login" | "recover";
const WORDS = {
  signup: { title: "Make it yours", go: "Make my page" },
  login: { title: "Welcome back", go: "Sign in" },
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
      <main className="card-form">
        <h1 className="big">Keep this safe</h1>
        <p>We don’t ask for your email, so this is the only way back in if you forget your password. We can’t show it again.</p>
        <p className="code">{saved.code}</p>
        <div className="flex gap-3">
          <button className="btn" type="button" onClick={() => navigator.clipboard?.writeText(saved.code).then(() => setCopied(true))}>{copied ? "Copied" : "Copy code"}</button>
          <button className="btn" data-main type="button" onClick={go}>I’ve saved it</button>
        </div>
      </main>
    );

  return (
    <main className="card-form">
      <h1 className="big">{WORDS[kind].title}</h1>
      <form onSubmit={submit}>
        <label>Your name here
          <span className="in"><span aria-hidden>alrighty.cyou/</span><input name="handle" value={name} onChange={(e) => setName(e.target.value.trim())} aria-label="Name" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={24} autoFocus={!first} /></span>
          {name && free?.problem && <span className="note" data-bad aria-live="polite">{free.problem}</span>}
        </label>
        {kind === "recover" && <label>Recovery code<input className="in" name="code" placeholder="abcd-efgh-jkmn-pqrs" autoComplete="off" autoCapitalize="none" required /></label>}
        <label>{kind === "recover" ? "New password" : "Password"}
          <input className="in" type="password" name="password" autoComplete={kind === "login" ? "current-password" : "new-password"} minLength={kind === "login" ? undefined : 8} required autoFocus={!!first} />
          {kind !== "login" && <span className="note font-normal">At least 8 characters</span>}
        </label>
        {needsCode && <label>Code from your authenticator app<input className="in" name="code" inputMode="text" autoComplete="one-time-code" autoFocus required /></label>}
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn" data-main disabled={busy}>{busy ? "One second" : WORDS[kind].go}</button>
      </form>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
        {kind === "signup" && <span>Already have a page? <Link className="link" href="/login">Sign in</Link></span>}
        {kind === "login" && <><Link className="link" href="/recover">Forgot your password?</Link><Link className="link" href="/signup">Make a page</Link></>}
        {kind === "recover" && <span>Remembered it? <Link className="link" href="/login">Sign in</Link></span>}
      </p>
    </main>
  );
}
