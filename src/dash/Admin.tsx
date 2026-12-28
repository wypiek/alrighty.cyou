"use client";

import { ExternalLink, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BadgeIcon, BADGES } from "@/components/badge-icon";
import { call } from "@/lib/client";
import type { Done, Person, Show, totals } from "@/server/admin";
import { usePage } from "./context";
import { Group, Seg } from "./ui";

const SHOWS: [Show, string][] = [["all", "Everyone"], ["verified", "Verified"], ["team", "The team"], ["badges", "Made a badge"], ["suspended", "Suspended"]];
const date = (t: number) => new Date(t).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
const size = (n: number) => (n >= 1073741824 ? `${+(n / 1073741824).toFixed(1)} GB` : `${Math.ceil(n / 1048576)} MB`);
type Found = { people: Person[]; found: number };

export function Admin({ first, log: past, totals: t, safe, me }: { first: Found; log: Done[]; totals: ReturnType<typeof totals>; safe: boolean; me: { id: number; owner: boolean } }) {
  const { attempt, say } = usePage();
  const [q, setQ] = useState(""), [show, setShow] = useState<Show>("all"), [list, setList] = useState(first), [log, setLog] = useState(past), [busy, setBusy] = useState(0);
  const turn = useRef(0), pages = useRef(1), fresh = useRef(true);

  useEffect(() => {
    if (fresh.current) return void (fresh.current = false);
    const mine = ++turn.current;
    const wait = setTimeout(() => void attempt(async () => {
      const got = await call<Found>("GET", `admin?q=${encodeURIComponent(q)}&show=${show}`);
      if (mine === turn.current) { pages.current = 1; setList(got); }
    }), 200);
    return () => clearTimeout(wait);
  }, [q, show, attempt]);
  const more = () => attempt(async () => {
    const mine = turn.current, got = await call<Found>("GET", `admin?q=${encodeURIComponent(q)}&show=${show}&page=${pages.current}`);
    if (mine !== turn.current) return;
    pages.current++;
    setList((l) => ({ found: got.found, people: [...l.people, ...got.people.filter((p) => !l.people.some((x) => x.id === p.id))] }));
  });
  const act = async (p: Person, what: string, body: object, done: string) => {
    setBusy(p.id);
    await attempt(async () => {
      const r = await call<{ person?: Person; gone?: true; log: Done[] }>("POST", "admin/" + what, { id: p.id, ...body });
      // Done to yourself, these end your own session.
      if (p.id === me.id && (r.gone || r.person?.suspended != null)) return void location.assign(r.gone ? "/" : "/login");
      setList((l) => (r.gone ? { found: l.found - 1, people: l.people.filter((x) => x.id !== p.id) } : { ...l, people: l.people.map((x) => (x.id === p.id ? r.person! : x)) }));
      setLog(r.log);
      say(done);
    });
    setBusy(0);
  };
  const role = (p: Person, what: "staff" | "developer") => {
    const on = !p[what], name = BADGES[what].name;
    if (on && p.id !== me.id && !confirm(`Give ${p.handle} the ${name} badge? They’ll be able to open this panel, verify people, and suspend or delete accounts.`)) return;
    void act(p, what, { on }, on ? `${p.handle} has ${name}` : `${p.handle} doesn’t have ${name} any more`);
  };
  const suspend = (p: Person) => {
    if (p.suspended !== null) return void act(p, "suspend", { on: false }, `${p.handle} is back`);
    const reason = prompt(p.id === me.id ? "Suspend your own account? You’ll be signed out, and only ./admin.sh unsuspend on the server can bring it back.\n\nReason:" : `Suspend ${p.handle}? Their page, files and pastes go offline and they’re signed out. Nothing is deleted.\n\nReason, which they’ll see when they sign in:`);
    if (reason !== null) void act(p, "suspend", { on: true, reason }, `${p.handle} is suspended`);
  };
  const erase = (p: Person) => {
    const typed = prompt(`Delete ${p.id === me.id ? "your own account" : p.handle} with ${p.id === me.id ? "your" : "their"} page and files? This can’t be undone.\n\nType the account’s name to go ahead:`);
    if (typed !== null) void act(p, "delete", { handle: typed }, `${p.handle} is deleted`);
  };

  return (
    <div className="plain">
      <div className="plain-head"><h1 className="big">Admin</h1></div>
      {!safe && <p className="adm-warn">Two-step sign-in is off on your account, so your password alone opens this panel. <Link href="/dash/account">Turn it on</Link></p>}
      <dl className="tally">{([["Accounts", t.accounts.toLocaleString("en")], ["New this week", t.week.toLocaleString("en")], ["Profile views", t.views.toLocaleString("en")], ["Stored", size(t.stored)]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <Group title="People" note={me.owner ? "You’re the owner, so you can change anyone here, staff and developers included. None of them can change your account." : "Only the owner can suspend, delete or choose staff and developers. Nobody else can change the owner’s account."}>
        <input className="in" type="search" placeholder="Search by name" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} />
        <Seg label="" value={show} set={(v) => setShow(v as Show)} options={SHOWS} />
        <p className="grp-note" role="status">{list.found === 0 ? "Nobody matches that." : `${list.found.toLocaleString("en")} ${list.found === 1 ? "account" : "accounts"}`}</p>
        <ul className="adm">{list.people.map((p) => {
          const off = busy === p.id, locked = p.owner && p.id !== me.id, fully = me.owner ? !locked : !(p.owner || p.staff || p.developer);
          return (
            <li key={p.id} className="card-row" data-off={p.suspended !== null || undefined}>
              {p.avatar ? <img src={p.avatar} alt="" loading="lazy" /> : <span className="adm-face" aria-hidden>{[...p.name][0]?.toUpperCase()}</span>}
              <div className="adm-who">
                <p><b>{p.name}</b>{(["owner", "verified", "developer", "staff"] as const).filter((k) => p[k]).map((k) => <span key={k} className="adm-has" title={BADGES[k].name} style={{ color: BADGES[k].color }}><BadgeIcon name={k} size={18} /><span className="sr-only">{BADGES[k].name}</span></span>)}</p>
                <small>@{p.handle}{p.aliases.length > 0 && ` (also ${p.aliases.join(", ")})`}, joined {date(p.created)}, {p.views.toLocaleString("en")} {p.views === 1 ? "view" : "views"}</small>
                {p.suspended !== null && <small><b>Suspended</b>{p.suspended && `: ${p.suspended}`}</small>}
              </div>
              <div className="adm-do">
                {locked && <small>Only the owner can change this</small>}
                {!locked && <button className="btn" data-small data-main={!p.verified || undefined} disabled={off} onClick={() => void act(p, "verify", { on: !p.verified }, p.verified ? `${p.handle} isn’t verified any more` : `${p.handle} is verified`)}>{p.verified ? "Remove Verified" : "Verify"}</button>}
                {fully && <button className="btn" data-small disabled={off} onClick={() => suspend(p)}>{p.suspended !== null ? "Lift suspension" : "Suspend"}</button>}
                {fully && <button className="btn" data-small disabled={off} onClick={() => erase(p)}>Delete</button>}
                <a className="icon-btn" href={`/${p.handle}`} target="_blank" rel="noopener" aria-label={`Open ${p.handle}’s page`}><ExternalLink size={16} /></a>
              </div>
              {me.owner && !locked && <div className="adm-made adm-roles"><small>On the team as</small>{(["staff", "developer"] as const).map((k) => <button key={k} className="btn" data-small aria-pressed={p[k]} disabled={off || (p.suspended !== null && !p[k])} onClick={() => role(p, k)}>{BADGES[k].name}</button>)}</div>}
              {p.badges.length > 0 && <div className="adm-made"><small>Badges they made</small>{p.badges.map((b) => (
                <span key={b.id}>{b.image ? <img src={b.image} alt="" /> : <span className="adm-dot" style={{ color: b.color }}><BadgeIcon name={b.icon} size={16} /></span>}{b.name || "No name"}
                  {!locked && <button aria-label={`Remove the badge ${b.name || "without a name"}`} disabled={off} onClick={() => confirm(`Remove “${b.name || "No name"}” from ${p.handle}?`) && void act(p, "badge", { badge: b.id }, "Badge removed")}><X size={14} strokeWidth={3} /></button>}</span>
              ))}</div>}
            </li>
          );
        })}</ul>
        {list.people.length < list.found && <button className="btn justify-self-start" onClick={() => void more()}>Show more</button>}
      </Group>
      <Group title="What’s been done">
        {log.length ? <ul className="adm-log">{log.map((l, i) => <li key={i}><span><b>{l.by}</b> {l.what} <b>{l.who}</b></span><small>{new Date(l.at).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></li>)}</ul> : <p className="grp-note">Nothing yet. Everything done here or with the script is written down.</p>}
      </Group>
    </div>
  );
}
