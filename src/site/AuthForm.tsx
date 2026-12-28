"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { call, message } from "@/lib/client";
import { parseDoc, type Doc } from "@/lib/doc";
import { newDoc } from "@/lib/presets";
import { SAMPLE } from "@/lib/sample";
import { Preview } from "@/profile/Preview";
import { Brand } from "./Brand";
import { useFree } from "./Claim";
import { Mark } from "./Mark";

type Kind = "signup" | "login" | "recover";
const WORDS = {
  signup: { title: "Make it yours", line: "Two boxes and you’re in. We don’t ask for your email.", go: "Make my page" },
  login: { title: "Welcome back", line: "Your page is where you left it.", go: "Sign in" },
  recover: { title: "Get back in", line: "Use the recovery code you saved when you signed up.", go: "Set new password" },
};

export function AuthForm({ kind, name: first = "", next = "/dash/edit/profile" }: { kind: Kind; name?: string; next?: string }) {
  const [name, setName] = useState(first);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  const [saved, setSaved] = useState<{ code: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [show, setShow] = useState(false);
  const [down, setDown] = useState(false);
  const lift = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The look made on the front page, if there is one, so it can be seen coming along.
  const [draft, setDraft] = useState<Doc | null>(null);
  useEffect(() => { try { const raw = localStorage.getItem("alrighty-draft"); setDraft(raw ? parseDoc(JSON.parse(raw)) : newDoc()); } catch { setDraft(newDoc()); } }, []);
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

  const typed = () => { setDown(true); clearTimeout(lift.current); lift.current = setTimeout(() => setDown(false), 130); };
  const other = kind === "signup" ? <Link href="/login" className="btn" data-small>Sign in</Link> : <Link href="/signup" className="btn" data-small>Make a page</Link>;
  const status = kind !== "signup" ? null : name && free ? (free.problem ? <span className="note" data-bad>{free.problem}</span> : <span className="note" data-good>Nobody has it yet.</span>) : <span className="note">Letters, numbers, - and _</span>;

  return (
    <div className="auth">
      <div className="auth-form">
        <header className="bar"><Brand /><nav>{!saved && other}</nav></header>
        {saved ? (
          <main>
            <div><h1 className="big">Keep this safe</h1><p>We don’t ask for your email, so this code is the only way back in if you forget your password. We can’t show it again.</p></div>
            <div className="sheet">
              <p className="code">{saved.code}</p>
              <div className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
                <button className="btn" type="button" onClick={() => navigator.clipboard?.writeText(saved.code).then(() => setCopied(true))}>{copied ? "Copied" : "Copy code"}</button>
                <button className="btn" data-main type="button" onClick={go}>I’ve saved it</button>
              </div>
            </div>
          </main>
        ) : (
          <main>
            <div><h1 className="big">{WORDS[kind].title}</h1><p>{WORDS[kind].line}</p></div>
            <form className="sheet" onSubmit={submit} onInput={typed}>
              <label>{kind === "signup" ? "Pick your name" : "Your name"}
                <span className="in"><span aria-hidden>alrighty.cyou/</span><input name="handle" value={name} onChange={(e) => setName(e.target.value.trim())} aria-label="Name" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={24} autoFocus={!first} /></span>
                {status && <span aria-live="polite" className="grid">{status}</span>}
              </label>
              {kind === "recover" && <label>Recovery code<input className="in" name="code" placeholder="abcd-efgh-jkmn-pqrs" autoComplete="off" autoCapitalize="none" required /></label>}
              <div className="grid grid-cols-1 gap-1.5">
                <span className="label"><label htmlFor="password">{kind === "recover" ? "New password" : "Password"}</label>{kind === "login" && <Link className="link" href="/recover">Forgot it?</Link>}</span>
                <span className="in"><input id="password" type={show ? "text" : "password"} name="password" autoComplete={kind === "login" ? "current-password" : "new-password"} minLength={kind === "login" ? undefined : 8} required autoFocus={!!first} /><button type="button" aria-pressed={show} aria-label="Show password" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></span>
                {kind !== "login" && <span className="note">At least 8 characters</span>}
              </div>
              {needsCode && <label>Code from your authenticator app<input className="in" name="code" inputMode="text" autoComplete="one-time-code" autoFocus required /></label>}
              {error && <p className="err" role="alert">{error}</p>}
              <button className="btn" data-main disabled={busy}>{busy ? "One second" : WORDS[kind].go}</button>
            </form>
            {kind === "recover" && <p>Remembered it? <Link className="link" href="/login">Sign in</Link></p>}
          </main>
        )}
      </div>
      <aside className="auth-show" aria-label={kind === "signup" ? "Your page so far" : undefined} aria-hidden={kind !== "signup" || undefined} inert>
        {kind === "signup"
          ? draft && <div className="slab"><Preview doc={{ ...draft, name: name || "yourname", bio: { ...draft.bio, lines: ["A line or two about you."] }, links: SAMPLE }} info={{ handle: name || "yourname", uid: 1, created: 0, views: 0, badges: [] }} title="Your page so far" /></div>
          : <span className="contents" data-down={down || busy || undefined}><Mark className="auth-key" size={320} /></span>}
      </aside>
    </div>
  );
}
