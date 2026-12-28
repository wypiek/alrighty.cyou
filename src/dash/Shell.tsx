"use client";

import { AppWindow, Award, Check, ChevronDown, DoorOpen, Image as Picture, LayoutGrid, LayoutTemplate, Link2, Music, Palette, Share2, Sparkles, SwatchBook, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { call } from "@/lib/client";
import { Brand } from "@/site/Brand";
import { usePage } from "./context";
import { SECTIONS, type Section } from "./sections";

const TABS: string[][] = [["/dash/edit/profile", "My page"], ["/dash", "Numbers"], ["/dash/templates", "Templates"], ["/dash/files", "Files"], ["/dash/pastes", "Pastes"], ["/dash/account", "Account"]];
const ADMIN = ["/dash/admin", "Admin"];

const GROUPS: [string, Section[]][] = [["What’s on it", ["profile", "links", "widgets", "music", "badges"]], ["How it looks", ["presets", "layout", "background", "card", "type", "effects"]], ["Coming in", ["enter", "preview"]]];
const ICONS: Record<Section, typeof Link2> = { profile: UserRound, links: Link2, widgets: LayoutGrid, music: Music, badges: Award, presets: SwatchBook, layout: LayoutTemplate, background: Picture, card: AppWindow, type: Palette, effects: Sparkles, enter: DoorOpen, preview: Share2 };

export function Shell({ accounts, admin, children }: { accounts: string[]; admin: boolean; children: ReactNode }) {
  const path = usePathname(), router = useRouter(), editing = path.startsWith("/dash/edit/");
  const { info, dirty, saving, save, undo, attempt } = usePage();
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const shut = (e: Event) => { const m = menu.current; if (m?.open && (e instanceof KeyboardEvent ? e.key === "Escape" : !m.contains(e.target as Node))) m.open = false; };
    addEventListener("pointerdown", shut);
    addEventListener("keydown", shut);
    return () => { removeEventListener("pointerdown", shut); removeEventListener("keydown", shut); };
  }, []);
  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);
  const swap = (handle: string) => (!dirty || confirm("You have changes that aren’t saved. Switch accounts anyway?")) && attempt(async () => { await call("POST", "switch", { handle }); location.href = "/dash"; });
  return (
    <div className="dash">
      <header className="dash-bar">
        <Brand />
        <nav className="tray dash-tabs" aria-label="Dashboard">{(admin ? [...TABS, ADMIN] : TABS).map(([href, label]) => { const on = href === path || (editing && label === "My page"); return <Link key={href} href={href} aria-current={on ? "page" : undefined}>{label}</Link>; })}</nav>
        <div className="dash-end">
          {(editing || dirty) && <p className="dash-says" role="status" data-dirty={dirty || undefined}>{dirty ? "Not saved yet" : <><Check size={16} strokeWidth={3} aria-hidden />All saved</>}</p>}
          {dirty && <><button className="btn dash-undo" data-small onClick={undo}>Undo all</button><button className="btn" data-small data-main disabled={saving} onClick={() => void save()}>{saving ? "Saving" : "Save"}</button></>}
          <a className="btn dash-open" data-small href={`/${info.handle}`} target="_blank" rel="noopener">Open page</a>
          <details className="menu" ref={menu}>
            <summary className="btn" data-small aria-label="Accounts"><span className="truncate max-w-[9ch]">{info.handle}</span><ChevronDown size={15} strokeWidth={2.5} aria-hidden /></summary>
            <div>
              <a className="small" href={`/${info.handle}`} target="_blank" rel="noopener">Open my page</a>
              {accounts.filter((a) => a !== info.handle).map((a) => <button key={a} onClick={() => void swap(a)}>Switch to {a}</button>)}
              {accounts.length < 3 && <Link href="/login">Add an account</Link>}
              <button onClick={() => void attempt(async () => { const { more } = await call<{ more: boolean }>("POST", "logout"); location.href = more ? "/dash" : "/"; })}>Sign out</button>
            </div>
          </details>
        </div>
      </header>
      {editing ? (
        <div className="dash-edit">
          <nav className="rail" aria-label="Parts of your page">{GROUPS.map(([title, keys]) => (
            <div key={title}><h2>{title}</h2>{keys.map((k) => { const Icon = ICONS[k]; return <Link key={k} href={`/dash/edit/${k}`} aria-current={path === `/dash/edit/${k}` ? "page" : undefined}><Icon size={18} strokeWidth={2.2} aria-hidden />{SECTIONS[k]}</Link>; })}</div>
          ))}</nav>
          <select className="in dash-pick" aria-label="Part of your page" value={path.split("/")[3]} onChange={(e) => router.push(`/dash/edit/${e.target.value}`)}>{GROUPS.map(([title, keys]) => <optgroup key={title} label={title}>{keys.map((k) => <option key={k} value={k}>{SECTIONS[k]}</option>)}</optgroup>)}</select>
          <main>{children}</main>
        </div>
      ) : <main>{children}</main>}
    </div>
  );
}
