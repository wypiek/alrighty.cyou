"use client";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/client";
import { Field, Key } from "./keys";

const TEXT = {
  signup: { title: "Make it yours", go: "Make my page" },
  login: { title: "Welcome back", go: "Sign in" },
  recover: { title: "Get back in", go: "Set new password" },
};

export function AuthForm({ mode, name = "" }: { mode: keyof typeof TEXT; name?: string }) {
  const [handle, setHandle] = useState(name);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [recovery, setRecovery] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const out = await api<{ recovery?: string }>(mode, "POST", { handle, password, code });
      if (out.recovery) setRecovery(out.recovery);
      else location.assign("/edit");
    } catch (err) {
      setError(err as ApiError);
      setBusy(false);
    }
  }

  if (recovery)
    return (
      <div className="card-form">
        <h1>Keep this code</h1>
        <p>We don't ask for your email, so this is the only way back in if you forget your password. We can't show it again.</p>
        <p className="code">{recovery}</p>
        <div className="row">
          <Key onClick={() => navigator.clipboard.writeText(recovery).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy code"}</Key>
          <Key tone="bright" onClick={() => location.assign("/edit")}>I've saved it</Key>
        </div>
      </div>
    );

  const at = (field: string) => (error?.field === field ? error.message : undefined);
  return (
    <form className="card-form" onSubmit={submit} noValidate>
      <h1>{TEXT[mode].title}</h1>
      <Field label="Your name here" prefix="alrighty.cyou/" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
        value={handle} onChange={(e) => setHandle(e.target.value)} error={at("handle")} autoFocus={!name} />
      {mode === "recover" && (
        <Field label="Recovery code" autoComplete="off" autoCapitalize="none" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} error={at("code")} />
      )}
      <Field label={mode === "recover" ? "New password" : "Password"} type="password" name="password" autoComplete={mode === "login" ? "current-password" : "new-password"}
        value={password} onChange={(e) => setPassword(e.target.value)} error={at("password")} hint={mode === "login" ? undefined : "At least 8 characters"} autoFocus={!!name} />
      {error && !error.field && <p className="note note-bad" role="alert">{error.message}</p>}
      <Key type="submit" tone="bright" wide disabled={busy}>{busy ? "One second" : TEXT[mode].go}</Key>
      <p className="aside">
        {mode === "signup" && <>Already have a page? <Link href="/login">Sign in</Link></>}
        {mode === "login" && <><Link href="/recover">Forgot your password?</Link> <Link href="/">Make a page</Link></>}
        {mode === "recover" && <>Remembered it? <Link href="/login">Sign in</Link></>}
      </p>
    </form>
  );
}
