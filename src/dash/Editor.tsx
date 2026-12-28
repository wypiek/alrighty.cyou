"use client";

import { Plus, RotateCcw, Trash2, Eye, EyeOff, ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { BadgeIcon, BADGES } from "@/components/badge-icon";
import { BADGE_ART, claims } from "@/lib/claims";
import { BG_EFFECTS, BUTTONS, FINISHES, FRAMES, hasFace, BORDER_FX, CLICK_EFFECTS, CURSOR_EFFECTS, ENTER_ICONS, ENTRANCES, FONTS, JOINED, NAME_EFFECTS, newId, Link as LinkSchema, Widget as WidgetSchema, Track as TrackSchema, Project as ProjectSchema, Custom as CustomSchema, type LinkT, type WidgetT } from "@/lib/doc";
import { linkUrl, platform, PLATFORMS } from "@/lib/platforms";
import type { Doc } from "@/lib/doc";
import { applyPreset, PRESETS, presetOf } from "@/lib/presets";
import { Name } from "@/profile/Name";
import { Preview } from "@/profile/Preview";
import { wantsWhite } from "@/profile/tone";
import { fontStack, rank } from "@/profile/ProfileView";
import { Glyph, WIDGET_INFO } from "@/profile/Widgets";
import { Keys } from "@/site/Keys";
import { Shot } from "@/site/Shot";
import { usePage } from "./context";
import { useCropper } from "./Cropper";
import { SECTIONS, type Section } from "./sections";
import { Color, Field, File, Group, Pick, Range, Seg, Sortable, Text, Tiles, Toggle, Two } from "./ui";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1).replace("-", " ");
const opts = (list: readonly string[], names: Record<string, string> = {}) => list.map((v) => [v, names[v] ?? cap(v)] as const);

export function Editor({ section }: { section: Section }) {
  const { doc, info } = usePage();
  const [phone, setPhone] = useState(false);
  const [view, setView] = useState("edit");
  const [take, setTake] = useState(0);
  const Body = PANELS[section];
  return (
    <div className="edit" data-view={view}>
      <div className="edit-swap"><Keys tray quiet label="View" value={view} set={setView} options={[["edit", "Edit"], ["preview", "Preview"]]} /></div>
      <div className="edit-form"><h1 className="big">{SECTIONS[section]}</h1><Body /></div>
      <aside className="edit-view" data-phone={phone || undefined} aria-label="Preview">
        <div className="edit-tools">
          <span>alrighty.cyou/<b>{info.handle}</b></span>
          <Keys tray quiet label="Preview size" value={phone ? "phone" : "wide"} set={(v) => setPhone(v === "phone")} options={[["wide", "Wide"], ["phone", "Phone"]]} />
          <button className="icon-btn" aria-label="Play the entrance again" title="Play the entrance again" onClick={() => setTake((t) => t + 1)}><RotateCcw size={18} strokeWidth={2.4} /></button>
        </div>
        <div className="slab"><Preview key={take} doc={doc} info={info} /></div>
      </aside>
    </div>
  );
}

function Profile() {
  const { doc, set } = usePage();
  const { ask, cropper } = useCropper();
  const lines = doc.bio.lines.length ? doc.bio.lines : [""];
  return (
    <>
      {cropper}
      <Group title="Pictures">
        <File label="Profile picture" slot="image" value={doc.avatar} set={(v) => set("avatar", v)} before={ask} note="PNG, JPG, GIF, WebP or AVIF, up to 10 MB" />
        <File label="Banner" slot="image" value={doc.banner} set={(v) => set("banner", v)} note="Shown on the Card, Banner and Folio layouts" />
      </Group>
      <Group title="About you">
        <Text label="Display name" value={doc.name} set={(v) => set("name", v)} max={40} />
        <Two>
          <Text label="Pronouns" value={doc.pronouns} set={(v) => set("pronouns", v)} max={24} />
          <Text label="Occupation" value={doc.occupation} set={(v) => set("occupation", v)} max={40} />
        </Two>
        <Text label="Location" value={doc.location} set={(v) => set("location", v)} max={40} />
      </Group>
      <Group title="Bio" action={doc.bio.lines.length < 12 && <button className="btn" data-small onClick={() => set("bio", { lines: [...lines, ""] })}><Plus size={15} />Line</button>}>
        {lines.map((l, i) => (
          <div key={i} className="inline">
            <input className="in" aria-label={`Bio line ${i + 1}`} value={l} maxLength={240} onChange={(e) => set("bio", { lines: lines.map((x, j) => (j === i ? e.target.value : x)) })} />
            {i > 0 && <button className="icon-btn" aria-label="Move line up" onClick={() => { const n = [...lines]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set("bio", { lines: n }); }}><ChevronDown size={16} className="rotate-180" /></button>}
            {lines.length > 1 && <button className="icon-btn" aria-label="Remove line" onClick={() => set("bio", { lines: lines.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>}
          </div>
        ))}
        <Toggle label="Type it out" note="Types each line, holds it, then moves to the next" on={doc.bio.typed} set={(v) => set("bio", { typed: v })} />
        {doc.bio.typed && <><Range label="Typing" value={doc.bio.type} min={10} max={300} unit=" ms a letter" set={(v) => set("bio", { type: v })} /><Range label="Erasing" value={doc.bio.erase} min={5} max={200} unit=" ms a letter" set={(v) => set("bio", { erase: v })} /><Range label="Hold" value={doc.bio.hold} min={300} max={8000} step={100} unit=" ms" set={(v) => set("bio", { hold: v })} /></>}
      </Group>
      <Group title="Small print">
        <Toggle label="View count" on={doc.show.views} set={(v) => set("show", { views: v })} />
        <Toggle label="Account number" on={doc.show.uid} set={(v) => set("show", { uid: v })} />
        <Toggle label="Share button" on={doc.show.share} set={(v) => set("show", { share: v })} />
        <Toggle label="Appear on the leaderboard" on={doc.show.board} set={(v) => set("show", { board: v })} />
        <Pick label="Join date" value={doc.show.joined} set={(v) => set("show", { joined: v as never })} options={opts(JOINED, { none: "Hidden", short: "Dec 2026", long: "28 December 2026", relative: "3 months ago" })} />
      </Group>
      <Group title="Discord" note={<>Your status comes through Lanyard, a free service. Join <a href="https://discord.gg/lanyard" target="_blank" rel="noreferrer">discord.gg/lanyard</a> once, then paste your user ID here.</>}>
        <Text label="Discord user ID" value={doc.discord.id} set={(v) => set("discord", { id: v.replace(/\D/g, "") })} hint="123456789012345678" max={21} />
        <Toggle label="Use my Discord picture" on={doc.discord.avatar} set={(v) => set("discord", { avatar: v })} />
        <Toggle label="Show my avatar decoration" on={doc.discord.decoration} set={(v) => set("discord", { decoration: v })} />
        <Toggle label="Show what I’m doing" note="Games, songs and custom status" on={doc.discord.activity} set={(v) => set("discord", { activity: v })} />
        <Toggle label="Show my server tag" on={doc.discord.tag} set={(v) => set("discord", { tag: v })} />
        <Text label="When I’m not doing anything" value={doc.discord.idle} set={(v) => set("discord", { idle: v })} hint="Probably asleep" max={60} />
      </Group>
    </>
  );
}

function Links() {
  const { doc, set } = usePage();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const put = (id: string, v: Partial<LinkT>) => set("links", doc.links.map((l) => (l.id === id ? { ...l, ...v } : l)));
  const add = (p: string) => { const l = LinkSchema.parse({ id: newId(), platform: p }); set("links", [...doc.links, l]); setOpen(l.id); setQ(""); };
  const found = PLATFORMS.filter((p) => p.label.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = [...new Set(found.map((p) => p.group))];
  return (
    <>
      <Group title="Your links" note={doc.links.length ? undefined : "Nothing here yet. Pick a site below to add your first one."}>
        <Sortable items={doc.links} set={(v) => set("links", v)} label={(l) => platform(l.platform).label}>
          {(l, grip) => {
            const p = platform(l.platform), bad = l.value.trim() && p.prefix && !linkUrl(l);
            return (
              <div className="card-row" data-off={l.hidden || undefined}>
                <div className="card-line">
                  {grip}
                  <span className="card-icon">{l.icon ? <img src={l.icon} alt="" width={20} height={20} /> : <Glyph id={p.id} size={20} />}</span>
                  <input className="in" aria-label={p.label} value={l.value} placeholder={p.hint} onChange={(e) => put(l.id, { value: e.target.value })} spellCheck={false} autoCapitalize="none" autoFocus={open === l.id && !l.value} />
                  <button className="icon-btn" aria-label={l.hidden ? "Show" : "Hide"} onClick={() => put(l.id, { hidden: !l.hidden })}>{l.hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  <button className="icon-btn" aria-label={`Options for ${p.label}`} aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)}><ChevronDown size={17} /></button>
                </div>
                {bad && <p className="err">That doesn’t look like a working address.</p>}
                {open === l.id && (
                  <div className="card-more">
                    <Two><Text label="Label" value={l.label} set={(v) => put(l.id, { label: v })} hint={p.label} max={60} /><Color label="Colour" value={l.color} set={(v) => put(l.id, { color: v })} clear /></Two>
                    <Text label="Small line under it" value={l.note} set={(v) => put(l.id, { note: v })} max={80} note="Only on buttons" />
                    <Toggle label="Make it the bright one" note="Fills the button with your accent colour" on={l.bright} set={(v) => put(l.id, { bright: v })} />
                    <Toggle label="Show as a button" note="A full-width row with its label" on={l.button} set={(v) => put(l.id, { button: v })} />
                    <Toggle label="Copy instead of open" on={l.copy || !p.prefix} set={(v) => put(l.id, { copy: v })} />
                    <Toggle label="Glow" on={l.glow} set={(v) => put(l.id, { glow: v })} />
                    <File small label="Your own icon" slot="image" value={l.icon} set={(v) => put(l.id, { icon: v })} />
                    <button className="btn justify-self-start" data-small data-bad onClick={() => set("links", doc.links.filter((x) => x.id !== l.id))}><Trash2 size={15} />Remove link</button>
                  </div>
                )}
              </div>
            );
          }}
        </Sortable>
      </Group>
      <Group title="Add a link">
        <input className="in" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${PLATFORMS.length} sites`} aria-label="Search sites" />
        {!found.length && <p className="grp-note">No match. Use <button className="underline" onClick={() => add("custom")}>a custom link</button> and give it your own icon.</p>}
        {groups.map((g) => (
          <div key={g} className="plats"><h3>{g}</h3>{found.filter((p) => p.group === g).map((p) => <button key={p.id} onClick={() => add(p.id)}><Glyph id={p.id} size={18} />{p.label}</button>)}</div>
        ))}
      </Group>
    </>
  );
}

function Widgets() {
  const { doc, set } = usePage();
  const put = (id: string, v: Partial<WidgetT>) => set("widgets", doc.widgets.map((w) => (w.id === id ? { ...w, ...v } : w)));
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <>
      <Group title="Your widgets" note={doc.widgets.length ? undefined : "Nothing here yet. Add one below."}>
        <Sortable items={doc.widgets} set={(v) => set("widgets", v)} label={(w) => WIDGET_INFO[w.type].label}>
          {(w, grip) => {
            const i = WIDGET_INFO[w.type];
            return (
              <div className="card-row">
                <div className="card-line">{grip}<b className="grow">{i.label}</b><button className="icon-btn" aria-label={`Remove ${i.label}`} onClick={() => set("widgets", doc.widgets.filter((x) => x.id !== w.id))}><Trash2 size={16} /></button></div>
                <div className="card-more">
                  {w.type === "clock" ? <Pick label="Time zone" value={w.value || zone} set={(v) => put(w.id, { value: v })} options={Intl.supportedValuesOf("timeZone").map((z) => [z, z.replaceAll("_", " ")])} />
                    : w.type === "countdown" ? <Field label="Date and time"><input className="in" type="datetime-local" value={w.value} onChange={(e) => put(w.id, { value: e.target.value })} /></Field>
                    : w.type === "image" ? <File label="Picture" slot="image" value={w.value} set={(v) => put(w.id, { value: v })} />
                    : i.field && <Text label={i.field} value={w.value} set={(v) => put(w.id, { value: v })} hint={w.type === "discord" && doc.discord.id ? doc.discord.id : i.hint} note={i.say} />}
                  {["clock", "countdown", "note"].includes(w.type) && <Text label="Title" value={w.title} set={(v) => put(w.id, { title: v })} max={80} />}
                  {w.type === "countdown" && <Text label="When it gets there" value={w.body} set={(v) => put(w.id, { body: v })} hint="It’s here." max={80} />}
                  {w.type === "note" && <Text label="Text" area={4} value={w.body} set={(v) => put(w.id, { body: v })} max={600} />}
                  {w.type === "image" && <><Text label="Description" value={w.title} set={(v) => put(w.id, { title: v })} note="Read aloud to people who can’t see it" /><Text label="Opens" value={w.extra} set={(v) => put(w.id, { extra: v })} hint="https://example.com" /></>}
                  <Toggle label="Full width" note="On the Bare, Banner and Folio layouts" on={w.wide} set={(v) => put(w.id, { wide: v })} />
                </div>
              </div>
            );
          }}
        </Sortable>
      </Group>
      {doc.widgets.length < 12 && (
        <Group title="Add a widget"><div className="plats">{Object.entries(WIDGET_INFO).map(([t, i]) => <button key={t} onClick={() => set("widgets", [...doc.widgets, WidgetSchema.parse({ id: newId(), type: t, value: t === "clock" ? zone : "" })])}>{i.icon && <Glyph id={i.icon} size={18} />}{i.label}</button>)}</div></Group>
      )}
    </>
  );
}

function MusicPanel() {
  const { doc, set } = usePage();
  const a = doc.audio;
  const put = (id: string, v: object) => set("audio", { tracks: a.tracks.map((t) => (t.id === id ? { ...t, ...v } : t)) });
  return (
    <>
      <Group title="Songs" note="Only upload music you’re allowed to share." action={a.tracks.length < 10 && <button className="btn" data-small onClick={() => set("audio", { tracks: [...a.tracks, TrackSchema.parse({ id: newId() })] })}><Plus size={15} />Song</button>}>
        <Sortable items={a.tracks} set={(v) => set("audio", { tracks: v })} label={(t) => t.title || "song"}>
          {(t, grip) => (
            <div className="card-row">
              <div className="card-line">{grip}<b className="grow truncate">{t.title || "New song"}</b><button className="icon-btn" aria-label="Remove song" onClick={() => set("audio", { tracks: a.tracks.filter((x) => x.id !== t.id) })}><Trash2 size={16} /></button></div>
              <div className="card-more">
                <Two><Text label="Title" value={t.title} set={(v) => put(t.id, { title: v })} max={80} /><Text label="Artist" value={t.artist} set={(v) => put(t.id, { artist: v })} max={80} /></Two>
                <Two><File small label={t.src ? "Audio added" : "Audio"} slot="audio" value={t.src} set={(v) => put(t.id, { src: v })} note="Up to 20 MB" /><File small label="Cover" slot="image" value={t.cover} set={(v) => put(t.id, { cover: v })} /></Two>
                {t.src && <audio src={t.src} controls className="w-full h-9" />}
              </div>
            </div>
          )}
        </Sortable>
      </Group>
      <Group title="Playback" note="Browsers block sound until a visitor clicks. Turn on the enter screen to have music start with that first click.">
        <Toggle label="Player" note="Song, progress and controls on your page" on={a.player} set={(v) => set("audio", { player: v })} />
        <Toggle label="Volume button" on={a.volumeButton} set={(v) => set("audio", { volumeButton: v })} />
        <Toggle label="Shuffle" on={a.shuffle} set={(v) => set("audio", { shuffle: v })} />
        <Range label="Starting volume" value={a.volume} unit="%" set={(v) => set("audio", { volume: v })} />
        <Range label="Start the first song at" value={a.start} max={300} unit=" s" set={(v) => set("audio", { start: v })} />
      </Group>
    </>
  );
}

function Badges() {
  const { doc, info, set } = usePage();
  const b = doc.badges;
  const mine = [...info.badges.filter((id) => id !== "verified").map((id) => ({ id, custom: false })), ...b.custom.map((c) => ({ id: c.id, custom: true }))].sort((x, y) => rank(b.order, x.id) - rank(b.order, y.id));
  const missing = Object.keys(BADGES).filter((k) => !info.badges.includes(k) && !BADGES[k].given);
  const row = (x: { id: string }, grip: React.ReactNode) => {
    const c = b.custom.find((y) => y.id === x.id), info = BADGES[x.id], color = c?.color ?? b.colors[x.id] ?? (wantsWhite(doc.color.text) ? info.color : info.light), off = b.hidden.includes(x.id);
    return (
      <div className="card-row" data-off={off || undefined}>
        <div className="card-line">
          {grip ?? <span className="grip-gap" />}<span style={{ color }}>{c?.image ? <img src={c.image} alt="" width={22} height={22} /> : <BadgeIcon name={c?.icon ?? x.id} size={22} />}</span>
          <span className="grow min-w-0"><b>{c ? c.name || "Your badge" : info.name}</b>{!c && <small className="block">{x.id === "verified" ? "Shows on your picture, or after your name if you don’t have one" : info.how}</small>}</span>
          <label className="swatch" style={{ "--c": color } as React.CSSProperties}><input type="color" value={color} aria-label="Colour" onChange={(e) => (c ? set("badges", { custom: b.custom.map((y) => (y.id === c.id ? { ...y, color: e.target.value } : y)) }) : set("badges", { colors: { ...b.colors, [x.id]: e.target.value } }))} /></label>
          <button className="icon-btn" aria-label={off ? "Show" : "Hide"} onClick={() => set("badges", { hidden: off ? b.hidden.filter((h) => h !== x.id) : [...b.hidden, x.id] })}>{off ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          {c && <button className="icon-btn" aria-label="Delete badge" onClick={() => set("badges", { custom: b.custom.filter((y) => y.id !== c.id) })}><Trash2 size={16} /></button>}
        </div>
        {c && (
          <div className="card-more">
            <Text label="Name" value={c.name} max={24} note={claims(c.name) ? <span className="err" role="alert">Only the site can give out a badge like that. Pick another name.</span> : undefined} set={(v) => set("badges", { custom: b.custom.map((y) => (y.id === c.id ? { ...y, name: v } : y)) })} />
            <Tiles label="Icon" value={c.image ? "" : c.icon} options={BADGE_ART.map((a) => [a, cap(a)])} set={(v) => set("badges", { custom: b.custom.map((y) => (y.id === c.id ? { ...y, icon: v as typeof y.icon, image: "" } : y)) })} render={(v, l) => <span title={l} style={{ color }}><BadgeIcon name={v} size={24} /></span>} />
            <File small label="Or upload an icon" slot="image" value={c.image} set={(v) => set("badges", { custom: b.custom.map((y) => (y.id === c.id ? { ...y, image: v } : y)) })} />
          </div>
        )}
      </div>
    );
  };
  return (
    <>
      <Group title="Your badges" note={mine.length || info.badges.includes("verified") ? undefined : "You don’t have any yet. Make your own below."}>
        {info.badges.includes("verified") && row({ id: "verified" }, null)}
        <Sortable items={mine} set={(v) => set("badges", { order: v.map((x) => x.id) })} label={(x) => BADGES[x.id]?.name ?? "badge"}>
          {row}
        </Sortable>
        {b.custom.length < 10 && <button className="btn justify-self-start" onClick={() => set("badges", { custom: [...b.custom, CustomSchema.parse({ id: newId(), name: "", icon: "star", color: "#ffd23f" })] })}><Plus size={16} />Make a badge</button>}
      </Group>
      <Group title="Display">
        <Toggle label="Show badges" on={b.show} set={(v) => set("badges", { show: v })} />
        <Toggle label="All in one colour" on={b.mono} set={(v) => set("badges", { mono: v })} />
        {b.mono && <Color label="Badge colour" value={b.color} set={(v) => set("badges", { color: v })} />}
      </Group>
      {missing.length > 0 && <Group title="Still to earn"><ul className="grid gap-3">{missing.map((k) => <li key={k} className="flex items-center gap-3 text-muted-foreground"><BadgeIcon name={k} size={24} /><span><b className="text-foreground font-semibold">{BADGES[k].name}</b><small className="block">{BADGES[k].how}</small></span></li>)}</ul></Group>}
    </>
  );
}

const WIRE: Record<string, ReactNode> = {
  card: <><i style={{ inset: "14% 31%" }} /><b style={{ left: "44%", top: "23%", width: "12%", aspectRatio: 1, borderRadius: 99 }} /><b style={{ left: "38%", right: "38%", top: "50%", height: 4 }} /><b style={{ left: "42%", right: "42%", top: "64%", height: 4 }} /></>,
  tabs: <><i style={{ inset: "20% 25%" }} /><b style={{ left: "31%", top: "30%", width: "10%", aspectRatio: 1, borderRadius: 99 }} /><b style={{ left: "45%", right: "36%", top: "35%", height: 4 }} /><b style={{ left: "31%", right: "50%", top: "58%", height: 6 }} /><b style={{ left: "52%", right: "31%", top: "58%", height: 6, opacity: 0.4 }} /></>,
  bare: <><b style={{ left: "42%", top: "14%", width: "15%", aspectRatio: 1, borderRadius: 99 }} />{[50, 64, 78].map((t) => <i key={t} style={{ left: "33%", right: "33%", top: `${t}%`, height: "9%" }} />)}</>,
  banner: <><i style={{ inset: "10% 14%" }} /><b style={{ left: "17%", right: "17%", top: "15%", height: "28%", opacity: 0.5 }} /><b style={{ left: "21%", top: "33%", width: "12%", aspectRatio: 1, borderRadius: 99 }} /><b style={{ left: "21%", right: "56%", top: "66%", height: 4 }} /><b style={{ left: "52%", right: "19%", top: "56%", height: "24%", opacity: 0.5 }} /></>,
  folio: <><i style={{ left: "14%", right: "57%", top: "12%", bottom: "30%" }} /><i style={{ left: "14%", right: "57%", top: "74%", bottom: "12%" }} /><i style={{ left: "46%", right: "14%", top: "12%", bottom: "62%" }} /><i style={{ left: "46%", right: "14%", top: "42%", bottom: "12%" }} /></>,
};
function Presets() {
  const { doc, info, change } = usePage();
  const [before, setBefore] = useState<Doc | null>(null);
  const on = presetOf(doc);
  const back = () => { if (before) change(() => before); setBefore(null); };
  return (
    <Group title="Start from a look" note="A preset only changes how your page looks. Everything you’ve written or uploaded stays, and you can change any setting afterwards." action={before && <button className="btn" data-small onClick={back}>Put mine back</button>}>
      <ul className="presets">{PRESETS.map((p) => (
        <li key={p.id} data-on={p === on || undefined}>
          <span className="tpl-shot"><Shot doc={applyPreset(doc, p)} handle={info.handle} /></span>
          <button aria-pressed={p === on} onClick={() => { if (p === on) return; setBefore((b) => b ?? doc); change((d) => applyPreset(d, p)); }}>{p.name}</button>
        </li>
      ))}</ul>
    </Group>
  );
}

function Layout() {
  const { doc, set } = usePage();
  const l = doc.layout, put = (v: Partial<typeof l>) => set("layout", v), f = doc.folio;
  return (
    <>
      <Group title="Arrangement">
        <Tiles label="Layout" value={l.kind} set={(v) => put({ kind: v as never })} options={opts(["card", "tabs", "bare", "banner", "folio"])} render={(v, n) => <><span className="wire">{WIRE[v]}</span>{n}</>} />
        <Seg label="Line things up" value={l.align} set={(v) => put({ align: v as never })} options={opts(["left", "center", "right"], { center: "Centre" })} />
        <Seg label="Place on screen" value={l.place} set={(v) => put({ place: v as never })} options={opts(["top", "middle", "bottom"])} />
        {l.kind === "tabs" && <Seg label="Open first" value={l.first} set={(v) => put({ first: v as never })} options={[["links", "Links"], ["widgets", "More"]]} />}
      </Group>
      {l.kind === "folio" && (
        <>
          <Group title="About me and skills">
            <Text label="About me" area={6} value={f.about} set={(v) => set("folio", { about: v })} max={1500} />
            <Text label="Skills" value={f.skills.join(", ")} set={(v) => set("folio", { skills: v.split(",").map((s) => s.trimStart()) })} hint="Illustration, Blender, Polish" note="Separate them with commas" />
          </Group>
          <Group title="Projects" action={f.projects.length < 12 && <button className="btn" data-small onClick={() => set("folio", { projects: [...f.projects, ProjectSchema.parse({ id: newId() })] })}><Plus size={15} />Project</button>}>
            <Sortable items={f.projects} set={(v) => set("folio", { projects: v })} label={(p) => p.title || "project"}>
              {(p, grip) => { const up = (v: object) => set("folio", { projects: f.projects.map((x) => (x.id === p.id ? { ...x, ...v } : x)) }); return (
                <div className="card-row"><div className="card-line">{grip}<b className="grow truncate">{p.title || "New project"}</b><button className="icon-btn" aria-label="Remove project" onClick={() => set("folio", { projects: f.projects.filter((x) => x.id !== p.id) })}><Trash2 size={16} /></button></div>
                  <div className="card-more"><Two><Text label="Title" value={p.title} set={(v) => up({ title: v })} max={60} /><Text label="Link" value={p.url} set={(v) => up({ url: v })} hint="https://" /></Two><Text label="Description" value={p.text} set={(v) => up({ text: v })} max={200} /><File small label="Picture" slot="image" value={p.image} set={(v) => up({ image: v })} /></div></div>); }}
            </Sortable>
          </Group>
        </>
      )}
      <Group title="Sizes">
        <Range label="Width" value={l.width} min={320} max={960} step={10} unit=" px" set={(v) => put({ width: v })} />
        <Range label="Spacing" value={l.gap} min={4} max={32} unit=" px" set={(v) => put({ gap: v })} />
        <Tiles label="Picture frame" value={l.frame} set={(v) => put({ frame: v as never })} options={opts(FRAMES, { orbit: "Name running round", pin: "Map pin", photo: "Taped photo", bezel: "Metal ring" })} />
        <Range label="Picture size" value={l.avatarSize} min={48} max={200} step={2} unit=" px" set={(v) => put({ avatarSize: v })} />
        <Range label="Picture roundness" value={l.avatarRadius} max={50} unit="%" set={(v) => put({ avatarRadius: v })} />
        <Range label="Icon size" value={l.iconSize} min={16} max={48} unit=" px" set={(v) => put({ iconSize: v })} />
        <Range label="Banner height" value={l.bannerHeight} min={80} max={320} step={5} unit=" px" set={(v) => put({ bannerHeight: v })} />
        <Range label="Banner roundness" value={l.bannerRadius} max={40} unit=" px" set={(v) => put({ bannerRadius: v })} />
      </Group>
    </>
  );
}

function Background() {
  const { doc, set } = usePage();
  const b = doc.bg, put = (v: Partial<typeof b>) => set("bg", v);
  return (
    <>
      <Group title="Picture or video">
        <File label="Background" slot="background" value={b.media} set={(v) => put({ media: v })} note="Images, GIFs, MP4 or WebM, up to 100 MB" />
        {b.media && <Seg label="Fit" value={b.fit} set={(v) => put({ fit: v as never })} options={[["cover", "Fill"], ["contain", "Whole"], ["tile", "Tile"]]} />}
        <Range label="Blur" value={b.blur} max={60} unit=" px" set={(v) => put({ blur: v })} />
        <Range label="Darken" value={b.dim} max={95} unit="%" set={(v) => put({ dim: v })} />
        <Toggle label="Follow the cursor" note="Drifts a little as people move" on={b.drift} set={(v) => put({ drift: v })} />
      </Group>
      <Group title="Colour">
        <Two><Color label={b.gradient ? "From" : "Colour"} value={b.color} set={(v) => put({ color: v })} />{b.gradient && <Color label="To" value={b.color2} set={(v) => put({ color2: v })} />}</Two>
        <Toggle label="Gradient" on={b.gradient} set={(v) => put({ gradient: v })} />
        {b.gradient && <Range label="Angle" value={b.angle} max={360} unit="°" set={(v) => put({ angle: v })} />}
      </Group>
      <Group title="Effect">
        <Tiles label="Background effect" value={b.effect} set={(v) => put({ effect: v as never })} options={opts(BG_EFFECTS, { rays: "Side rays", map: "Live map", grid: "Graph paper", brick: "Brick wall", steel: "Brushed steel" })} />
        {b.effect !== "none" && <><Color label="Effect colour" value={b.effectColor} set={(v) => put({ effectColor: v })} /><Range label="Amount" value={b.amount} min={5} unit="%" set={(v) => put({ amount: v })} /><Range label="Speed" value={b.speed} min={10} max={200} unit="%" set={(v) => put({ speed: v })} /></>}
      </Group>
    </>
  );
}

function CardPanel() {
  const { doc, set } = usePage();
  const c = doc.card, put = (v: Partial<typeof c>) => set("card", v);
  return (
    <>
      <Group title="Surface" note={doc.layout.kind === "bare" ? "The Bare layout has no card, so these only show on the others." : undefined}>
        <Toggle label="Show the card" on={c.show} set={(v) => put({ show: v })} />
        <Tiles label="Made of" value={c.finish} set={(v) => put({ finish: v as never })} options={opts(FINISHES, { none: "Plain", foil: "Foil trading card", window: "Old desktop window", ink: "Comic panel", steel: "Brushed steel", board: "Framed board", sheet: "Drawing sheet" })} />
        <Two><Color label={c.gradient ? "From" : "Colour"} value={c.color} set={(v) => put({ color: v })} />{c.gradient && <Color label="To" value={c.color2} set={(v) => put({ color2: v })} />}</Two>
        <Toggle label="Gradient" on={c.gradient} set={(v) => put({ gradient: v })} />
        {c.gradient && <Range label="Angle" value={c.angle} max={360} unit="°" set={(v) => put({ angle: v })} />}
        <Range label="Opacity" value={c.opacity} unit="%" set={(v) => put({ opacity: v })} />
        <Range label="Blur behind" value={c.blur} max={60} unit=" px" set={(v) => put({ blur: v })} />
        <Toggle label="Liquid glass" note="Bends the background at the edges. Frosted in browsers that can’t." on={c.glass} set={(v) => put({ glass: v })} />
      </Group>
      <Group title="Shape">
        <Range label="Roundness" value={c.radius} max={60} unit=" px" set={(v) => put({ radius: v })} />
        <Range label="Padding" value={c.padding} min={12} max={56} unit=" px" set={(v) => put({ padding: v })} />
        <Range label="Shadow" value={c.shadow} unit="%" set={(v) => put({ shadow: v })} />
        <Range label="Tilt with the cursor" value={c.tilt} max={30} unit="°" set={(v) => put({ tilt: v })} />
      </Group>
      <Group title="Border">
        <Range label="Width" value={c.border} max={8} step={0.5} unit=" px" set={(v) => put({ border: v })} />
        <Color label="Colour" value={c.borderColor} set={(v) => put({ borderColor: v })} />
        <Range label="Opacity" value={c.borderOpacity} unit="%" set={(v) => put({ borderOpacity: v })} />
        <Tiles label="Animated border" value={c.borderFx} set={(v) => put({ borderFx: v as never })} options={opts(BORDER_FX, { twin: "Two beams" })} />
        {c.borderFx !== "none" && c.borderFx !== "rainbow" && <Two><Color label="Beam" value={c.borderFxColor} set={(v) => put({ borderFxColor: v })} /><Color label="Second colour" value={c.borderFxColor2} set={(v) => put({ borderFxColor2: v })} /></Two>}
      </Group>
    </>
  );
}

function TypePanel() {
  const { doc, set } = usePage();
  const c = doc.color, f = doc.font, faces = FONTS.filter(([v]) => v !== "custom" || f.custom);
  const face = (v: string, l: string) => <span style={{ fontFamily: v === "custom" ? "own-font" : fontStack(v) }}>{l}</span>;
  return (
    <>
      {f.custom && <style>{`@font-face{font-family:"own-font";src:url("${f.custom}")}`}</style>}
      <Group title="Colours">
        <Two><Color label="Accent" value={c.accent} set={(v) => set("color", { accent: v })} /><Color label="Text" value={c.text} set={(v) => set("color", { text: v })} /></Two>
        <Two><Color label="Quiet text" value={c.muted} set={(v) => set("color", { muted: v })} /><Color label="Icons" value={c.icon} set={(v) => set("color", { icon: v })} /></Two>
        <Toggle label="Icons in one colour" note="Off, each icon uses its brand colour" on={c.mono} set={(v) => set("color", { mono: v })} />
        {doc.layout.button === "flat" && <Toggle label="Fill boxes with the accent" note="Buttons, widgets and the player" on={c.swap} set={(v) => set("color", { swap: v })} />}
      </Group>
      <Group title="Buttons">
        <Tiles label="Made of" value={doc.layout.button} set={(v) => set("layout", { button: v as never })} options={opts(BUTTONS, { key: "Keys that press", frost: "Frosted glass", gloss: "Moulded plastic", sticker: "Stickers", tape: "Label tape", stub: "Tickets", bevel: "Old desktop", patch: "Stitched patches", ink: "Comic ink", rack: "Rack switches", neon: "Neon tubes", draft: "Drafting lines", print: "Till roll" })} />
        {hasFace(doc.layout.button) && <><Two><Color label="Button" value={c.cap} set={(v) => set("color", { cap: v })} /><Color label="Lettering" value={c.capText} set={(v) => set("color", { capText: v })} /></Two>
          {["key", "gloss", "patch", "ink", "rack"].includes(doc.layout.button) && <Color label={doc.layout.button === "key" ? "Plate underneath" : doc.layout.button === "rack" ? "Lamp" : doc.layout.button === "patch" ? "Thread" : "Edge and shadow"} value={c.plate} set={(v) => set("color", { plate: v })} />}</>}
          {!hasFace(doc.layout.button) && doc.layout.button !== "flat" && <Two><Color label="Lines" value={c.plate} set={(v) => set("color", { plate: v })} />{doc.layout.button === "neon" && <Color label="Every other one" value={c.hover} set={(v) => set("color", { hover: v })} />}</Two>}
          {doc.layout.button === "patch" && <Two><Color label="Second patch" value={c.hover} set={(v) => set("color", { hover: v })} /><Color label="Its lettering" value={c.hoverText} set={(v) => set("color", { hoverText: v })} /></Two>}
          {doc.layout.button === "key" && <><Two><Color label="Key, pointed at" value={c.hover} set={(v) => set("color", { hover: v })} /><Color label="Lettering, pointed at" value={c.hoverText} set={(v) => set("color", { hoverText: v })} /></Two></>}
        <Range label="Roundness" value={doc.layout.buttonRadius} max={32} unit=" px" set={(v) => set("layout", { buttonRadius: v })} />
      </Group>
      <Group title="Glow">
        <Color label="Glow colour" value={doc.glow.color} set={(v) => set("glow", { color: v })} />
        <Range label="Name" value={doc.glow.name} unit="%" set={(v) => set("glow", { name: v })} />
        <Range label="Icons" value={doc.glow.icons} unit="%" set={(v) => set("glow", { icons: v })} />
        <Range label="Badges" value={doc.glow.badges} unit="%" set={(v) => set("glow", { badges: v })} />
        <Range label="Picture" value={doc.glow.avatar} unit="%" set={(v) => set("glow", { avatar: v })} />
      </Group>
      <Group title="Fonts">
        <File label="Your own font" slot="font" value={f.custom} set={(v) => set("font", v ? { custom: v, family: "custom", nameFamily: "custom" } : { custom: "", ...(f.family === "custom" && { family: "rubik" }), ...(f.nameFamily === "custom" && { nameFamily: "rubik" }) })} note={f.custom ? "In use as Your own" : "TTF, OTF, WOFF or WOFF2, up to 5 MB"} />
        <Tiles label="Name" value={f.nameFamily} set={(v) => set("font", { nameFamily: v })} options={faces} render={face} />
        <Tiles label="Everything else" value={f.family} set={(v) => set("font", { family: v })} options={faces} render={face} />
        <Seg label="Name weight" value={f.weight} set={(v) => set("font", { weight: v as never })} options={[["regular", "Regular"], ["bold", "Bold"]]} />
        <Range label="Name size" value={f.nameSize} min={16} max={96} unit=" px" set={(v) => set("font", { nameSize: v })} />
        <Range label="Text size" value={f.size} min={12} max={22} step={0.5} unit=" px" set={(v) => set("font", { size: v })} />
        <Range label="Letter spacing" value={f.spacing} min={-10} max={40} set={(v) => set("font", { spacing: v })} />
      </Group>
    </>
  );
}

function Effects() {
  const { doc, info, set } = usePage();
  const n = doc.nameFx, c = doc.cursor, sample = (doc.name || info.handle).slice(0, 14);
  return (
    <>
      <Group title="Name">
        <Tiles label="Name effect" value={n.kind} set={(v) => set("nameFx", { kind: v as never })} options={opts(NAME_EFFECTS, { extrude: "3D letters", diecut: "Sticker", tape: "Label tape", display: "Display" })} render={(v, l) => <><span className="fx-name" style={{ background: doc.bg.color, color: doc.color.text }}><Name text={sample} fx={{ ...n, kind: v as never }} /></span><small>{l}</small></>} />
        {n.kind !== "none" && <Two><Color label="First colour" value={n.color} set={(v) => set("nameFx", { color: v })} /><Color label="Second colour" value={n.color2} set={(v) => set("nameFx", { color2: v })} /></Two>}
        <Toggle label="Show @handle under the name" on={n.at} set={(v) => set("nameFx", { at: v })} />
      </Group>
      <Group title="Cursor">
        <File label="Cursor picture" slot="cursor" value={c.image} set={(v) => set("cursor", { image: v })} note="Browsers ignore cursors larger than 128 by 128 pixels" />
        <Tiles label="Trail" value={c.effect} set={(v) => set("cursor", { effect: v as never })} options={opts(CURSOR_EFFECTS)} />
        {c.effect !== "none" && <Color label="Trail colour" value={c.color} set={(v) => set("cursor", { color: v })} />}
      </Group>
      <Group title="Clicks">
        <Tiles label="When someone clicks" value={c.click} set={(v) => set("cursor", { click: v as never })} options={opts(CLICK_EFFECTS)} />
        {c.click !== "none" && c.click !== "confetti" && <Color label="Click colour" value={c.clickColor} set={(v) => set("cursor", { clickColor: v })} />}
        <Toggle label="Click sound" on={doc.enter.sound} set={(v) => set("enter", { sound: v })} />
      </Group>
      <Group title="Browser tab">
        <Pick label="Tab title" value={doc.meta.titleFx} set={(v) => set("meta", { titleFx: v as never })} options={[["none", "Still"], ["type", "Types itself"], ["scroll", "Scrolls"], ["blink", "Swaps with @handle"]]} note="Plays on your live page, not in this preview" />
      </Group>
    </>
  );
}

function EnterPanel() {
  const { doc, set } = usePage();
  const e = doc.enter;
  return (
    <>
      <Group title="Enter screen" note="A first click before the page opens. It also lets music start on its own.">
        <Toggle label="Use an enter screen" on={e.on} set={(v) => set("enter", { on: v })} />
        {e.on && <><Text label="Text" value={e.text} set={(v) => set("enter", { text: v })} max={80} /><Text label="Smaller text" value={e.sub} set={(v) => set("enter", { sub: v })} max={120} /><Tiles label="Icon" value={e.icon} set={(v) => set("enter", { icon: v as never })} options={opts(ENTER_ICONS, { down: "Arrow" })} /><Range label="Blur" value={e.blur} max={60} unit=" px" set={(v) => set("enter", { blur: v })} /></>}
      </Group>
      <Group title="Entrance"><Tiles label="How the page arrives" value={e.entrance} set={(v) => set("enter", { entrance: v as never })} options={opts(ENTRANCES)} /></Group>
    </>
  );
}

function PreviewPanel() {
  const { doc, info, set, dirty } = usePage();
  const m = doc.meta, title = m.title || `${doc.name || info.handle} (@${info.handle})`, text = m.description || doc.bio.lines.filter(Boolean).join(" ") || `${doc.name || info.handle}’s links, all in one place.`;
  return (
    <>
      <Group title="When someone pastes your link" note={dirty ? "The banner redraws after you save." : "This banner draws itself from your colours, name and pictures."}>
        <div className="embed" style={{ borderColor: m.color }}><small>alrighty.cyou</small><b>{title}</b><p>{text}</p>{!dirty && <img src={`/api/card/${info.handle}?t=${encodeURIComponent(JSON.stringify(doc)).length}-${m.image}-${m.overlay}`} alt="Your link banner" width={1200} height={630} />}</div>
      </Group>
      <Group title="Text">
        <Text label="Title" value={m.title} set={(v) => set("meta", { title: v })} max={70} hint={`${doc.name || info.handle} (@${info.handle})`} />
        <Text label="Description" area={3} value={m.description} set={(v) => set("meta", { description: v })} max={180} />
        <Color label="Embed colour" value={m.color} set={(v) => set("meta", { color: v })} />
      </Group>
      <Group title="Pictures">
        <File label="Your own banner" slot="image" value={m.image} set={(v) => set("meta", { image: v })} note="Best at 1200 by 630 pixels" />
        {m.image && <Toggle label="Put my name and picture on it" on={m.overlay} set={(v) => set("meta", { overlay: v })} />}
        <File label="Tab icon" slot="favicon" value={m.favicon} set={(v) => set("meta", { favicon: v })} note="A square PNG, ICO, GIF or WebP" />
      </Group>
      <Group title="Search"><Toggle label="Let search engines list my page" on={m.index} set={(v) => set("meta", { index: v })} /></Group>
    </>
  );
}

const PANELS: Record<Section, () => ReactNode> = {
  presets: Presets,
  profile: Profile, links: Links, widgets: Widgets, music: MusicPanel, badges: Badges, layout: Layout, background: Background, card: CardPanel, type: TypePanel, effects: Effects, enter: EnterPanel, preview: PreviewPanel,
};
