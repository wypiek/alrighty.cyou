"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { call } from "@/lib/client";
import { Brand } from "@/site/Brand";
import { usePage } from "./context";
import { SECTIONS } from "./sections";

const TABS = [["/dash/edit/profile", "My page"], ["/dash", "Numbers"], ["/dash/templates", "Templates"], ["/dash/files", "Files"], ["/dash/pastes", "Pastes"], ["/dash/account", "Account"]] as const;

export function Shell({ accounts, children }: { accounts: string[]; children: ReactNode }) {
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
        {(editing || dirty) && <p className="dash-says" role="status" data-dirty={dirty || undefined}>{dirty ? "Not saved yet" : "All saved"}</p>}
        <div className="dash-end">
          {dirty && <button className="btn" data-small onClick={undo}>Undo all</button>}
          {(editing || dirty) && <button className="btn" data-small data-main disabled={!dirty || saving} onClick={() => void save()}>{saving ? "Saving" : "Save"}</button>}
          <a className="btn dash-open" data-small href={`/${info.handle}`} target="_blank" rel="noopener">Open page</a>
          <details className="menu" ref={menu}>
            <summary className="btn" data-small aria-label="Accounts">{info.handle}</summary>
            <div>
              <a className="small" href={`/${info.handle}`} target="_blank" rel="noopener">Open my page</a>
              {accounts.filter((a) => a !== info.handle).map((a) => <button key={a} onClick={() => void swap(a)}>Switch to {a}</button>)}
              {accounts.length < 3 && <Link href="/login">Add an account</Link>}
              <button onClick={() => void attempt(async () => { const { more } = await call<{ more: boolean }>("POST", "logout"); location.href = more ? "/dash" : "/"; })}>Sign out</button>
            </div>
          </details>
        </div>
      </header>
      <nav className="dash-tabs" aria-label="Dashboard">{TABS.map(([href, label]) => { const on = href === path || (editing && label === "My page"); return <Link key={href} href={href} className="btn" data-on={on || undefined} aria-current={on ? "page" : undefined}>{label}</Link>; })}</nav>
      {editing && <nav className="dash-tabs" data-sub aria-label="Parts of your page">{Object.entries(SECTIONS).map(([k, label]) => { const on = path === `/dash/edit/${k}`; return <Link key={k} href={`/dash/edit/${k}`} scroll={false} className="btn" data-small data-on={on || undefined} aria-current={on ? "page" : undefined}>{label}</Link>; })}</nav>}
      {editing && <select className="in dash-pick" aria-label="Part of your page" value={path.split("/")[3]} onChange={(e) => router.push(`/dash/edit/${e.target.value}`)}>{Object.entries(SECTIONS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>}
      <main>{children}</main>
    </div>
  );
}
