"use client";

import { ArrowUpRight, AtSign, BarChart3, ChevronsUpDown, DoorOpen, FileImage, Image as ImageIcon, LayoutPanelLeft, Link2, Menu as MenuIcon, Music, Palette, PanelsTopLeft, ScanText, Settings, Share2, Sparkles, SquareStack, StickyNote, Trophy, UserRound, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu } from "@/components/liquikit/menu";
import { RailNav } from "@/components/ui/rail-nav";
import { call } from "@/lib/client";
import { Brand } from "@/site/Brand";
import { usePage } from "./context";
import { SECTIONS, type Section } from "./sections";

const ICONS: Record<Section, ReactNode> = {
  profile: <UserRound />, links: <Link2 />, widgets: <SquareStack />, music: <Music />, badges: <Trophy />, layout: <LayoutPanelLeft />, background: <ImageIcon />,
  card: <PanelsTopLeft />, type: <Palette />, effects: <Sparkles />, enter: <DoorOpen />, preview: <Share2 />,
};
const edit = (keys: Section[]) => keys.map((k) => ({ id: `/dash/edit/${k}`, href: `/dash/edit/${k}`, label: SECTIONS[k], icon: ICONS[k] }));
const row = (href: string, label: string, icon: ReactNode) => ({ id: href, href, label, icon });
const ITEMS = [
  row("/dash", "Numbers", <BarChart3 />),
  { heading: "What’s on it" }, ...edit(["profile", "links", "widgets", "music", "badges"]),
  { heading: "How it looks" }, ...edit(["layout", "background", "card", "type", "effects", "enter", "preview"]),
  { heading: "Everything else" }, row("/dash/templates", "Templates", <ScanText />), row("/dash/files", "Files", <FileImage />), row("/dash/pastes", "Pastes", <StickyNote />), row("/dash/account", "Account", <Settings />),
];

export function Shell({ accounts, children }: { accounts: string[]; children: ReactNode }) {
  const path = usePathname(), router = useRouter();
  const { info, dirty, attempt } = usePage();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const swap = (handle: string) => (!dirty || confirm("You have changes that aren’t saved. Switch accounts anyway?")) && attempt(async () => { await call("POST", "switch", { handle }); location.href = "/dash"; });
  return (
    <div className="dash">
      <aside data-open={open || undefined}>
        <div className="dash-top"><Brand href="/" /><button className="icon-btn dash-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
        <RailNav items={ITEMS} value={path} onValueChange={(id) => router.push(id)} aria-label="Dashboard" />
        <div className="dash-who">
          <a href={`/${info.handle}`} target="_blank" className="btn" data-small><AtSign size={14} />{info.handle}<ArrowUpRight size={14} /></a>
          <Menu.Root>
            <Menu.Trigger icon size="small" aria-label="Accounts"><ChevronsUpDown size={15} /></Menu.Trigger>
            <Menu.Popup side="top" align="end">
              {accounts.filter((a) => a !== info.handle).map((a) => <Menu.Item key={a} onClick={() => void swap(a)}>Switch to {a}</Menu.Item>)}
              {accounts.length < 3 && <Menu.Item onClick={() => router.push("/login")}>Add an account</Menu.Item>}
              <Menu.Item onClick={() => void attempt(async () => { const { more } = await call<{ more: boolean }>("POST", "logout"); location.href = more ? "/dash" : "/"; })}>Sign out</Menu.Item>
            </Menu.Popup>
          </Menu.Root>
        </div>
      </aside>
      <button className="btn dash-menu" onClick={() => setOpen(true)}><MenuIcon size={17} />Menu</button>
      <div className="dash-main">{children}</div>
    </div>
  );
}
