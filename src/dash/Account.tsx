"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { renderSVG } from "uqr";
import { useState, type FormEvent, type ReactNode } from "react";
import { call } from "@/lib/client";
import { usePage } from "./context";
import { Group } from "./ui";

type Session = { id: string; created: number; seen: number; agent: string; current: boolean };
const agentName = (a: string) => {
  const b = /Edg\//.test(a) ? "Edge" : /OPR\//.test(a) ? "Opera" : /Firefox\//.test(a) ? "Firefox" : /Chrome\//.test(a) ? "Chrome" : /Safari\//.test(a) ? "Safari" : "A browser";
  const o = /iPhone|iPad/.test(a) ? "iOS" : /Android/.test(a) ? "Android" : /Windows/.test(a) ? "Windows" : /Mac OS/.test(a) ? "macOS" : /Linux/.test(a) ? "Linux" : "";
  return o ? `${b} on ${o}` : b;
};

export function Account({ aliases, sessions, twoStep, max }: { aliases: string[]; sessions: Session[]; twoStep: boolean; max: number }) {
  const { info, attempt, say } = usePage();
  const router = useRouter();
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [recovery, setRecovery] = useState("");
  const form = (path: string, done: (r: Record<string, unknown>) => void, extra = {}) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    void attempt(async () => { done(await call("POST", path, { ...Object.fromEntries(new FormData(el)), ...extra })); el.reset(); router.refresh(); });
  };
  return (
    <div className="plain">
      <div className="plain-head"><h1 className="big">Account</h1></div>
      <div className="halves">
        <Group title="Your name" note={`You’re alrighty.cyou/${info.handle}. If you change it, the old name is free for anyone to take.`}>
          <form className="grid gap-3" onSubmit={form("rename", () => { location.reload(); })}>
            {info.badges.includes("verified") && <p className="grp-note">Verified belongs to {info.handle}, so you’ll lose it if you change your name.</p>}
            <In name="handle" label="New name" auto="off" /><Pass /><Go>Change name</Go>
          </form>
        </Group>
        <Group title="Extra names" note={`Up to ${max} more addresses that lead to your page.`}>
          <ul className="grid gap-2">{aliases.map((a) => <li key={a} className="flex items-center"><span className="grow">alrighty.cyou/{a}</span><button className="icon-btn" aria-label={`Give up ${a}`} onClick={() => confirm(`Give up ${a}? Someone else could take it.`) && void attempt(async () => { await call("DELETE", "alias/" + a); router.refresh(); })}><X size={16} /></button></li>)}</ul>
          {aliases.length < max && <form className="inline" onSubmit={form("alias", () => say("Name added"))}><input className="in" name="name" aria-label="Extra name" placeholder="anothername" autoCapitalize="none" required /><Go>Add</Go></form>}
        </Group>
        <Group title="Password">
          <form className="grid gap-3" onSubmit={form("password", () => say("Password changed", "Every other device was signed out."))}><Pass /><In name="next" label="New password" type="password" auto="new-password" min={8} /><Go>Change password</Go></form>
        </Group>
        <Group title="Two-step sign in" note={twoStep ? "On. You need your authenticator app to sign in." : "Asks for a code from an authenticator app when you sign in."}>
          {codes.length > 0 ? <><p className="grp-note">Keep these. Each one works once if you lose your phone.</p><pre className="in !h-auto py-3 text-sm leading-7">{codes.join("\n")}</pre></>
            : twoStep ? <form className="grid gap-3" onSubmit={form("totp", () => say("Two-step sign in is off"), { step: "disable" })}><Pass /><Go bad>Turn off</Go></form>
            : setup ? <form className="grid gap-3" onSubmit={form("totp", (r) => { setCodes(r.codes as string[]); setSetup(null); }, { step: "enable", secret: setup.secret })}>
                <div className="w-40 rounded-xl overflow-hidden bg-white p-2" dangerouslySetInnerHTML={{ __html: renderSVG(setup.uri, { border: 0 }) }} />
                <p className="grp-note break-all">Scan this, or type the key: {setup.secret}</p><In name="code" label="Code from the app" auto="one-time-code" /><Go>Turn on</Go></form>
            : <button className="btn justify-self-start" onClick={() => void attempt(async () => setSetup(await call("POST", "totp", { step: "start" })))}>Set it up</button>}
        </Group>
        <Group title="Recovery code" note="The way back in if you forget your password. Making a new one cancels the old one.">
          {recovery ? <code className="code">{recovery}</code> : <form className="grid gap-3" onSubmit={form("recovery", (r) => setRecovery(r.code as string))}><Pass /><Go>Make a new code</Go></form>}
        </Group>
        <Group title="Where you’re signed in">
          <ul className="grid gap-3">{sessions.map((s) => <li key={s.id} className="flex items-center gap-3"><span className="grow"><b className="font-semibold">{agentName(s.agent)}</b><small className="block text-muted-foreground">{s.current ? "This device" : `Last seen ${new Date(s.seen).toLocaleDateString("en", { day: "numeric", month: "long" })}`}</small></span>{!s.current && <button className="btn" data-small onClick={() => void attempt(async () => { await call("DELETE", "session/" + s.id); router.refresh(); })}>Sign out</button>}</li>)}</ul>
        </Group>
        <Group title="Your data" note="Everything we hold about you, in one file."><a className="btn justify-self-start" href="/api/export">Download</a></Group>
        <Group title="Delete account" note="Removes your page, files, pastes, templates and numbers right away. There’s no undo.">
          <form className="grid gap-3" onSubmit={(e) => { if (!confirm(`Delete ${info.handle} and everything in it?`)) return e.preventDefault(); form("delete", () => { location.href = "/"; })(e); }}><Pass /><Go bad>Delete everything</Go></form>
        </Group>
      </div>
    </div>
  );
}
const In = ({ name, label, type, auto, min }: { name: string; label: string; type?: string; auto?: string; min?: number }) => <label className="fld"><span>{label}</span><input className="in" name={name} type={type} autoComplete={auto} minLength={min} autoCapitalize="none" required /></label>;
const Pass = () => <In name="password" label="Current password" type="password" auto="current-password" />;
const Go = ({ children, bad }: { children: ReactNode; bad?: boolean }) => <button className="btn justify-self-start" data-bad={bad || undefined}>{children}</button>;
