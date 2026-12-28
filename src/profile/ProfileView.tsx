"use client";

import { ChevronDown, Hand, Heart, Lock, Pause, Play, Power, QrCode, SkipBack, SkipForward, Volume1, Volume2, VolumeX } from "lucide-react";
import { useStill } from "@/lib/still";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BadgeIcon, BADGES } from "@/components/badge-icon";
import { BorderBeam } from "@/components/ui/border-beam";
import { LiquidGlass } from "@/components/ui/liquid-glass";
import { Mark } from "@/site/Mark";
import { bottomOf, floor, wantsWhite } from "./tone";
import { hasFace, type Doc, type LinkT } from "@/lib/doc";
import { iconColor, linkUrl, platform, safeUrl } from "@/lib/platforms";
import { CANVAS_EFFECTS, startBackground } from "./fx/background";
import { startPointer } from "./fx/pointer";
import { useAudio, useLive, useNow, useTyped, type Audio, type LiveCard } from "./hooks";
import { Name } from "./Name";
import { Glyph, Widget } from "./Widgets";
import "./profile.css";
import "./materials.css";

export type Info = { handle: string; uid: number; created: number; views: number; badges: string[] };
type Mode = "live" | "preview";

const mixin = (hex: string, pct: number) => `color-mix(in srgb, ${hex} ${pct}%, transparent)`;
export const fontStack = (f: string) => (f === "custom" ? '"pf-custom", var(--font-ui)' : f === "rubik" ? "var(--font-ui)" : f === "commissioner" ? '"Commissioner Variable", var(--font-ui)' : `"${f}", var(--font-ui)`);

export function ProfileView({ doc, info, mode }: { doc: Doc; info: Info; mode: Mode }) {
  const still = useStill();
  const [open, setOpen] = useState(!doc.enter.on);
  const audio = useAudio(doc.audio, open);
  const presence = useLive("discord", doc.discord.id && (doc.discord.avatar || doc.discord.decoration) ? doc.discord.id : "", 60);
  const [note, setNote] = useState("");
  const L = doc.layout;

  useEffect(() => { if (mode === "preview") setOpen(!doc.enter.on); }, [doc.enter.on, mode]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 1800);
    return () => clearTimeout(t);
  }, [note]);

  const report = useCallback((kind: "view" | "click", key?: string) => {
    if (mode !== "live") return;
    const body = JSON.stringify({ handle: info.handle, kind, key, ref: document.referrer, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    void fetch("/api/hit", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  }, [info.handle, mode]);
  const sent = useRef(false);
  useEffect(() => {
    if (!sent.current) report("view");
    sent.current = true;
  }, [report]);
  useTitle(doc, info.handle, mode === "live" && !still);
  useClickSound(doc.enter.sound);

  const style = {
    "--a": doc.color.accent, "--a-ink": inkOn(doc.color.accent), "--t": doc.color.text, "--m": doc.color.muted, "--i": doc.color.icon,
    "--gap": `${L.gap}px`, "--icon": `${L.iconSize}px`, "--btn-r": `${L.buttonRadius}px`, "--ava": `${L.avatarSize}px`, "--ava-r": `${L.avatarRadius}%`,
    "--w": `${L.width}px`, "--pad": `${doc.card.padding}px`, "--r": `${doc.card.radius}px`, "--ban": `${L.bannerHeight}px`, "--ban-r": `${L.bannerRadius}px`,
    "--fs": `${doc.font.size}px`, "--ns": `${doc.font.nameSize}px`, "--ls": `${doc.font.spacing / 100}em`,
    "--glow": doc.glow.color, "--g-name": `${doc.glow.name * 0.22}px`, "--g-icon": `${doc.glow.icons * 0.16}px`, "--g-badge": `${doc.glow.badges * 0.14}px`, "--g-ava": `${doc.glow.avatar * 0.5}px`,
    "--name-font": fontStack(doc.font.nameFamily), "--name-w": doc.font.weight === "bold" ? 700 : 400,
    "--cap": doc.color.cap, "--cap-t": doc.color.capText, "--plate": doc.color.plate, "--hover": doc.color.hover, "--hover-t": doc.color.hoverText,
    "--wbg": hasFace(L.button) ? doc.color.cap : L.button !== "flat" ? "transparent" : doc.color.swap ? doc.color.accent : mixin(doc.color.text, 7), "--wt": hasFace(L.button) ? doc.color.capText : L.button === "flat" && doc.color.swap ? inkOn(doc.color.accent) : doc.color.text,
    fontFamily: fontStack(doc.font.family),
    cursor: doc.cursor.image ? `url("${doc.cursor.image}"), auto` : undefined,
  } as CSSProperties;

  const parts = {
    doc, info, audio, presence: presence ?? null,
    go: (l: LinkT) => report("click", l.id),
    say: setNote,
  };
  const Body = { card: CardLayout, tabs: TabsLayout, bare: BareLayout, banner: BannerLayout, folio: FolioLayout }[L.kind];

  return (
    <div className="pf" data-live={mode === "live" || undefined} data-buttons={L.button} data-frame={L.frame === "none" ? undefined : L.frame} data-layout={L.kind} data-align={L.align} data-place={L.place} data-cursor={doc.cursor.image ? "" : undefined} data-open={open || undefined} style={style}>
      {doc.font.custom && <style>{`@font-face{font-family:"pf-custom";src:url("${doc.font.custom}");font-display:swap}`}</style>}
      {(L.button === "chalk" || doc.card.finish === "board") && <svg width="0" height="0" className="pf-defs" aria-hidden><filter id="pf-rough" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" result="d" /><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.4" result="m" /><feComposite in="d" in2="m" operator="in" /></filter></svg>}
      <Stage bg={doc.bg} still={still} open={open} />
      {/* remount on opening, so the entrance plays when there is someone to see it */}
      <main key={`${open}-${doc.enter.entrance}`} className="pf-main" data-entrance={open ? doc.enter.entrance : undefined} inert={!open || undefined}>
        <Body {...parts} />
      </main>
      {open && <Made bg={doc.bg} away={mode !== "live"} />}
      {audio.track && <audio {...audio.bind} />}
      <div className="pf-corner">
        {audio.track && doc.audio.volumeButton && <Volume audio={audio} />}
      </div>
      {doc.show.share && <Share handle={info.handle} />}
      {(doc.cursor.effect !== "none" || doc.cursor.click !== "none") && !still && <Pointer cursor={doc.cursor} />}
      {!open && <Enter doc={doc} onOpen={() => { setOpen(true); }} />}
      <div className="pf-say" role="status" data-on={note ? "" : undefined}>{note}</div>
    </div>
  );
}

const SURFACES = new Set(["grid", "denim", "brick", "steel", "wood", "slate"]);
/** White on a brand's own colour as long as it can be made out, which is how brands do it. */
const brandInk = (hex: string) => (wantsWhite(hex, 0.3) ? "#ffffff" : "#14191a");
const inkOn = (hex: string) => (wantsWhite(hex) ? "#ffffff" : "#14191a");

/** The small link home under every page, white or dark to suit whatever is behind it. */
function Made({ bg, away }: { bg: Doc["bg"]; away: boolean }) {
  const [seen, setSeen] = useState<{ media: string; rgb: [number, number, number] | null } | null>(null);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!bg.media) return;
    const read = (el: HTMLImageElement | HTMLVideoElement) => () => setSeen({ media: bg.media, rgb: bottomOf(el) });
    const video = ref.current?.closest(".pf")?.querySelector<HTMLVideoElement>(".pf-media video");
    if (video) {
      const go = read(video);
      if (video.readyState >= 2) return go();
      video.addEventListener("loadeddata", go, { once: true });
      return () => video.removeEventListener("loadeddata", go);
    }
    const img = new Image();
    img.onload = read(img);
    img.src = bg.media;
    return () => { img.onload = null; };
  }, [bg.media]);
  const white = bg.media && seen?.media !== bg.media ? true : wantsWhite(floor(bg, bg.media ? seen?.rgb : null));
  return (
    <footer ref={ref} className="pf-made" data-white={white || undefined} data-media={bg.media ? "" : undefined}>
      <a href="https://alrighty.cyou" target={away ? "_blank" : undefined} rel={away ? "noopener" : undefined}><Mark mono size={18} />alrighty.cyou</a>
    </footer>
  );
}

function useTitle(doc: Doc, handle: string, on: boolean) {
  const fx = doc.meta.titleFx;
  useEffect(() => {
    if (!on || fx === "none") return;
    const base = document.title || handle, chars = [...base];
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (fx === "type") { const n = i % (2 * chars.length + 6); document.title = chars.slice(0, Math.max(1, n <= chars.length ? n : 2 * chars.length + 6 - n)).join(""); }
      if (fx === "scroll") { const k = i % (chars.length + 3); const s = [...chars, " ", "\u00b7", " "]; document.title = [...s.slice(k), ...s.slice(0, k)].join(""); }
      if (fx === "blink") document.title = i % 2 ? base : `@${handle}`;
    }, fx === "blink" ? 1400 : 320);
    return () => { clearInterval(t); document.title = base; };
  }, [fx, on, handle]);
}

function useClickSound(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let ctx: AudioContext | undefined;
    const tick = () => {
      ctx ??= new AudioContext();
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = "triangle";
      o.frequency.setValueAtTime(1500, t);
      o.frequency.exponentialRampToValueAtTime(320, t + 0.035);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.07);
    };
    addEventListener("pointerdown", tick);
    return () => { removeEventListener("pointerdown", tick); void ctx?.close(); };
  }, [on]);
}

// ---- behind everything ----

function Stage({ bg, still, open }: { bg: Doc["bg"]; still: boolean; open: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const video = /\.(mp4|webm)$/.test(bg.media);
  const drawn = CANVAS_EFFECTS.has(bg.effect);
  useEffect(() => {
    if (!canvas.current || !drawn) return;
    return startBackground(canvas.current, { light: !wantsWhite(bg.color), effect: bg.effect, color: bg.effectColor, amount: bg.amount, speed: bg.speed, still });
  }, [bg.effect, bg.effectColor, bg.color, bg.amount, bg.speed, still, drawn]);
  useEffect(() => {
    if (!bg.drift || still) return;
    const move = (e: PointerEvent) => layer.current?.style.setProperty("translate", `${(0.5 - e.clientX / innerWidth) * 26}px ${(0.5 - e.clientY / innerHeight) * 26}px`);
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [bg.drift, still]);
  const blur = bg.blur ? { filter: `blur(${bg.blur}px)`, inset: -bg.blur * 2 } : undefined;
  return (
    <div className="pf-stage" aria-hidden data-open={open || undefined} style={{ background: bg.gradient ? `linear-gradient(${bg.angle}deg, ${bg.color}, ${bg.color2})` : bg.color }}>
      <div ref={layer} className="pf-media" data-drift={bg.drift || undefined}>
        {bg.media && (video
          ? <video src={bg.media} autoPlay muted loop playsInline style={{ objectFit: bg.fit === "contain" ? "contain" : "cover", ...blur }} />
          : <div style={{ backgroundImage: `url("${bg.media}")`, backgroundSize: bg.fit === "tile" ? "auto" : bg.fit, backgroundRepeat: bg.fit === "tile" ? "repeat" : "no-repeat", ...blur }} />)}
      </div>
      {bg.dim > 0 && <div className="pf-dim" style={{ opacity: bg.dim / 100 }} />}
      {drawn && <canvas key={bg.effect + bg.effectColor} ref={canvas} />}
      {SURFACES.has(bg.effect) && <div className="pf-surface" data-kind={bg.effect} style={{ "--fx": bg.effectColor, opacity: 0.25 + (bg.amount / 100) * 0.75 } as CSSProperties} />}
      {(bg.effect === "scanlines" || bg.effect === "grain") && <div className={`pf-${bg.effect}`} style={{ "--fx": bg.effectColor, opacity: 0.15 + (bg.amount / 100) * 0.7, animationDuration: bg.effect === "grain" ? `${70 / bg.speed}s` : `${600 / bg.speed}s` } as CSSProperties} />}
    </div>
  );
}

function Pointer({ cursor }: { cursor: Doc["cursor"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { effect, color, click, clickColor } = cursor;
  useEffect(() => startPointer(ref.current!, { image: "", effect, color, click, clickColor }), [effect, color, click, clickColor]);
  return <canvas ref={ref} className="pf-pointer" aria-hidden />;
}

function Enter({ doc, onOpen }: { doc: Doc; onOpen: () => void }) {
  const Icon = { none: null, hand: Hand, power: Power, play: Play, lock: Lock, down: ChevronDown, heart: Heart }[doc.enter.icon];
  return (
    <button className="pf-enter" onClick={onOpen} autoFocus style={{ backdropFilter: `blur(${doc.enter.blur}px)`, WebkitBackdropFilter: `blur(${doc.enter.blur}px)` }}>
      {Icon && <Icon size={30} strokeWidth={1.6} />}
      <span>{doc.enter.text || "Enter"}</span>
      {doc.enter.sub && <small>{doc.enter.sub}</small>}
    </button>
  );
}

function Volume({ audio }: { audio: Audio }) {
  const last = useRef(audio.volume || 40);
  const Icon = audio.volume === 0 ? VolumeX : audio.volume < 50 ? Volume1 : Volume2;
  const mute = () => { if (audio.volume) { last.current = audio.volume; audio.setVolume(0); } else audio.setVolume(last.current); };
  return (
    <div className="pf-volume">
      <button onClick={mute} aria-label={audio.volume ? "Mute" : "Unmute"}><Icon size={18} /></button>
      <input type="range" min={0} max={100} value={audio.volume} onChange={(e) => audio.setVolume(+e.target.value)} aria-label="Volume" style={{ "--p": `${audio.volume}%` } as CSSProperties} />
    </div>
  );
}

function Share({ handle }: { handle: string }) {
  const [svg, setSvg] = useState("");
  const [copied, setCopied] = useState(false);
  const url = () => `${location.origin}/${handle}`;
  const show = async () => {
    if (svg) return setSvg("");
    setSvg((await import("uqr")).renderSVG(url(), { border: 1 }));
  };
  return (
    <div className="pf-share">
      <button onClick={show} aria-label="Share this page" aria-expanded={!!svg}><QrCode size={18} /></button>
      {svg && (
        <div className="pf-share-box">
          <div dangerouslySetInnerHTML={{ __html: svg }} />
          <button onClick={() => navigator.clipboard?.writeText(url()).then(() => setCopied(true))}>{copied ? "Copied" : "Copy link"}</button>
        </div>
      )}
    </div>
  );
}

// ---- pieces every layout is built from ----

type Parts = { doc: Doc; info: Info; audio: Audio; presence: LiveCard | null; go: (l: LinkT) => void; say: (s: string) => void };

/** The page's own address as a code to scan, on tickets and receipts. */
function Scan({ handle }: { handle: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => { void import("uqr").then((m) => setSvg(m.renderSVG(`${location.origin}/${handle}`, { border: 0 }))); }, [handle]);
  return <span className="pf-scan" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** `info` is given to the panel with the name on it, which carries whatever a finish prints about the page. */
function Panel({ doc, info, children, className = "" }: { doc: Doc; info?: Info; children: ReactNode; className?: string }) {
  const c = doc.card;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || (!c.tilt && c.finish !== "foil") || matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / (innerWidth / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / (innerHeight / 2)));
      el.style.setProperty("--mx", String((x + 1) / 2));
      el.style.setProperty("--my", String((y + 1) / 2));
      if (c.tilt) el.style.transform = `perspective(1100px) rotateX(${-y * c.tilt}deg) rotateY(${x * c.tilt}deg)`;
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); el.style.transform = ""; };
  }, [c.tilt, c.finish]);
  if (!c.show) return <div className={`pf-panel pf-in ${className}`} data-none><div className="pf-inner">{children}</div></div>;
  const fill = c.gradient ? `linear-gradient(${c.angle}deg, ${mixin(c.color, c.opacity)}, ${mixin(c.color2, c.opacity)})` : mixin(c.color, c.opacity);
  const shell: CSSProperties = { borderRadius: "var(--r)", boxShadow: c.shadow ? `0 ${c.shadow * 0.3}px ${c.shadow * 0.9}px -${c.shadow * 0.16}px rgb(0 0 0 / ${c.shadow * 0.008})` : undefined };
  const finish = className === "pf-slim" && c.finish !== "none" ? "slim" : c.finish;
  const foil = finish === "foil" && <span className="pf-foil" />;
  const top = finish === "window" ? <div className="pf-bar" aria-hidden><b>{info ? `${info.handle}` : ""}</b><i data-k="min" /><i data-k="max" /><i data-k="shut" /></div>
    : finish === "ticket" && info ? <div className="pf-strip" aria-hidden><span>alrighty.cyou</span><span>/{info.handle}</span></div> : null;
  const foot = !info ? null
    : finish === "ticket" ? <div className="pf-stub" aria-hidden><span><small>Name</small><b>{doc.name || info.handle}</b></span><span><small>Page</small><b>/{info.handle}</b></span><Scan handle={info.handle} /></div>
    : finish === "receipt" ? <div className="pf-till" aria-hidden><Scan handle={info.handle} /><span>alrighty.cyou/{info.handle}</span></div>
    : finish === "sheet" ? <div className="pf-block" aria-hidden><span><small>Drawn by</small>{doc.name || info.handle}</span><span><small>Page</small>/{info.handle}</span></div>
    : null;
  const edge = c.border > 0 && <span className="pf-edge" style={{ borderWidth: c.border, borderColor: mixin(c.borderColor, c.borderOpacity) }} />;
  const width = Math.max(1.5, c.border);
  const beam =
    c.borderFx === "beam" ? <BorderBeam color={c.borderFxColor} tailColor={mixin(c.borderFxColor2, 45)} width={width} />
    : c.borderFx === "twin" ? <BorderBeam color={c.borderFxColor} twin={c.borderFxColor2} width={width} />
    : c.borderFx === "rainbow" || c.borderFx === "pulse" ? <span className={`pf-edge-${c.borderFx}`} style={{ padding: width, "--e1": c.borderFxColor, "--e2": c.borderFxColor2 } as CSSProperties} />
    : null;
  return (
    <div ref={ref} className={`pf-panel pf-in ${className}`} data-finish={finish === "none" ? undefined : finish} style={{ ...shell, "--card": c.color, "--edge": c.borderColor } as CSSProperties}>
      {c.glass
        ? <LiquidGlass className="pf-shell" frost={Math.min(6, c.blur / 8)} tint={fill}>{foil}{top}<div className="pf-inner">{children}</div>{foot}</LiquidGlass>
        : <div className="pf-shell" style={{ background: fill, backdropFilter: c.blur ? `blur(${c.blur}px)` : undefined, WebkitBackdropFilter: c.blur ? `blur(${c.blur}px)` : undefined }}>{foil}{top}<div className="pf-inner">{children}</div>{foot}</div>}
      {edge}
      {beam}
    </div>
  );
}

const pictureOf = ({ doc, presence }: Parts) => (doc.discord.avatar && presence?.avatar) || doc.avatar;
/** These two have a gap where the picture goes, so without one a letter stands in for it. */
const hasPicture = (p: Parts) => !!pictureOf(p) || p.doc.layout.kind === "banner" || p.doc.layout.kind === "folio";
const isVerified = ({ doc, info }: Parts) => info.badges.includes("verified") && doc.badges.show && !doc.badges.hidden.includes("verified");
function Ava(p: Parts) {
  const { doc, info, presence } = p, src = pictureOf(p);
  if (!hasPicture(p)) return null;
  return (
    <span className="pf-ava">
      {src ? <img src={src} alt="" referrerPolicy="no-referrer" /> : <span className="pf-initial">{[...(doc.name || info.handle)][0]?.toUpperCase()}</span>}
      {doc.discord.decoration && presence?.decoration && <img className="pf-deco" src={presence.decoration} alt="" referrerPolicy="no-referrer" />}
      {doc.layout.frame === "orbit" && <Orbit word={info.handle} />}
      {isVerified(p) && <PictureTick doc={doc} />}
    </span>
  );
}
/** The handle, running round the picture. */
function Orbit({ word }: { word: string }) {
  const id = useId(), one = `${word} • `, n = Math.max(2, Math.round(46 / one.length));
  return (
    <svg className="pf-orbit" viewBox="0 0 200 200" aria-hidden>
      <path id={id} d="M100 14a86 86 0 1 1-.01 0" fill="none" />
      <text><textPath href={`#${id}`} textLength="536" lengthAdjust="spacing">{one.repeat(n)}</textPath></text>
    </svg>
  );
}
type Shown = { id: string; name: string; how: string; color: string; icon: string; image: string };
const siteBadge = (doc: Doc, id: string): Shown => ({ id, name: BADGES[id].name, how: BADGES[id].how, color: doc.badges.colors[id] ?? (wantsWhite(doc.color.text) ? BADGES[id].color : BADGES[id].light), icon: id, image: "" });
const Badge = ({ doc, x }: { doc: Doc; x: Shown }) => (
  <span className="pf-badge" tabIndex={0} data-tip={`${x.name}: ${x.how}`} aria-label={x.name} style={{ color: doc.badges.mono ? doc.badges.color : x.color }}>
    {x.image ? <img src={x.image} alt="" /> : <BadgeIcon name={x.icon} size={20} />}
  </span>
);
/** Verified, on the corner of the picture. It sits on a photo and not on the page, so it brings its own backing. */
function PictureTick({ doc }: { doc: Doc }) {
  const { frame, avatarRadius } = doc.layout, round = frame === "pin" || frame === "orbit" ? 50 : frame === "photo" ? 0 : avatarRadius;
  const color = doc.badges.mono ? doc.badges.color : doc.badges.colors.verified ?? BADGES.verified.color;
  return (
    <span className="pf-badge pf-tick" tabIndex={0} data-tip={`${BADGES.verified.name}: ${BADGES.verified.how}`} aria-label={BADGES.verified.name}
      style={{ color, "--round": Math.min(50, round) / 100, "--back": wantsWhite(color) ? "#fff" : "#0c0f14" } as CSSProperties}><BadgeIcon name="verified" /></span>
  );
}
/** Every badge but Verified, which goes on the picture, or after the name when there isn't one. */
function Badges({ doc, info }: Parts) {
  const b = doc.badges;
  const all = [
    ...info.badges.filter((id) => id !== "verified").map((id) => siteBadge(doc, id)),
    ...b.custom.map((c) => ({ id: c.id, name: c.name || "Badge", how: `made by ${info.handle}`, color: c.color, icon: c.icon, image: c.image })),
  ].filter((x) => !b.hidden.includes(x.id)).sort((x, y) => rank(b.order, x.id) - rank(b.order, y.id));
  if (!b.show || !all.length) return null;
  return (
    <div className="pf-badges">{all.map((x) => <Badge key={x.id} doc={doc} x={x} />)}</div>
  );
}
export const rank = (order: string[], id: string) => { const i = order.indexOf(id); return i < 0 ? 999 : i; };

/** Name effects drawn over the whole name as one box. */
const BOXED: Partial<Record<Doc["nameFx"]["kind"], string>> = { glitch: "", fuzzy: "", squiggle: "", chrome: "", sparkle: "", "rainbow-sparkle": "", tape: "plate", display: "plate" };
function Head(p: Parts) {
  const { doc, info } = p;
  const under = [doc.pronouns, doc.occupation].filter(Boolean);
  const name = <Name as="h1" text={doc.name || info.handle} fx={doc.nameFx} />;
  const verified = isVerified(p) && !hasPicture(p);
  return (
    <header className="pf-head">
      {verified ? <div className="pf-title" data-box={BOXED[doc.nameFx.kind]}>{name}<Badge doc={doc} x={siteBadge(doc, "verified")} /></div> : name}
      {doc.nameFx.at && <span className="pf-at">@{info.handle}</span>}
      {under.length > 0 && <p className="pf-under">{under.map((u, i) => <span key={i}>{u}</span>)}</p>}
    </header>
  );
}
function Bio({ doc }: Parts) {
  const still = useStill();
  const lines = doc.bio.lines.filter(Boolean);
  const typed = useTyped(lines, doc.bio, still || !doc.bio.typed);
  if (!lines.length) return null;
  if (doc.bio.typed) return <p className="pf-bio" aria-label={lines.join(". ")}><span aria-hidden>{typed || "\u200b"}<i className="pf-caret" /></span></p>;
  return <div className="pf-bio">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>;
}
const ago = (t: number, now: number) => {
  const d = Math.floor((now - t) / 86400000), f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return d < 31 ? f.format(-d, "day") : d < 365 ? f.format(-Math.floor(d / 30.4), "month") : f.format(-Math.floor(d / 365), "year");
};
function Facts({ doc, info }: Parts) {
  const now = useNow(60000);
  const s = doc.show, d = new Date(info.created);
  const joined = s.joined === "none" || !now ? "" : s.joined === "relative" ? ago(info.created, now) : d.toLocaleDateString("en", { timeZone: "UTC", ...(s.joined === "short" ? { month: "short", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" }) });
  const facts = [doc.location, s.views && `${info.views.toLocaleString("en")} ${info.views === 1 ? "view" : "views"}`, joined && `Joined ${joined}`, s.uid && `No. ${info.uid}`].filter(Boolean) as string[];
  return facts.length ? <ul className="pf-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul> : null;
}

function LinkItem({ l, doc, go, say, row }: { l: LinkT; row?: boolean } & Pick<Parts, "doc" | "go" | "say">) {
  const p = platform(l.platform), url = linkUrl(l), copies = l.copy || !url;
  const color = l.color || (row && l.bright ? "currentColor" : row && doc.layout.button !== "flat" && doc.color.mono ? "currentColor" : doc.color.mono ? doc.color.icon : iconColor(l.platform));
  const label = l.label || p.label;
  const icon = l.icon ? <img src={l.icon} alt="" className="pf-own" /> : <Glyph id={p.id} color={color} />;
  const inner = <>{row ? <span className="pf-chip">{icon}</span> : icon}{row && <span className="pf-row-label">{label}{(l.note || (copies && l.value !== label)) && <small>{l.note || l.value}</small>}</span>}</>;
  const own = l.color || iconColor(l.platform);
  const common = { style: { "--ic": own, "--ic-t": brandInk(own) } as CSSProperties, className: row ? "pf-row" : "pf-icon", "data-bright": (row && l.bright) || undefined, "data-glow": l.glow || undefined, "data-tip": row ? undefined : copies ? `${label}: ${l.value}` : label, "aria-label": copies ? `Copy ${label}` : label };
  if (copies) return <button {...common} onClick={() => { go(l); navigator.clipboard?.writeText(l.value).then(() => say(`Copied ${label}`), () => say(l.value)); }}>{inner}</button>;
  return <a {...common} href={url} target="_blank" rel="noopener noreferrer nofollow" onClick={() => go(l)}>{inner}</a>;
}
function Links({ doc, go, say, rows }: Parts & { rows?: boolean }) {
  const live = doc.links.filter((l) => !l.hidden && l.value.trim());
  const icons = rows ? [] : live.filter((l) => !l.button), buttons = rows ? live : live.filter((l) => l.button);
  return (
    <>
      {icons.length > 0 && <nav className="pf-icons" aria-label="Links">{icons.map((l) => <LinkItem key={l.id} l={l} doc={doc} go={go} say={say} />)}</nav>}
      {buttons.length > 0 && <nav className="pf-rows" aria-label="More links">{buttons.map((l) => <LinkItem key={l.id} l={l} row doc={doc} go={go} say={say} />)}</nav>}
    </>
  );
}
function Widgets({ doc }: Parts) {
  return doc.widgets.length ? <div className="pf-widgets">{doc.widgets.map((w) => <div key={w.id} data-wide={w.wide || undefined}><Widget w={w} doc={doc} /></div>)}</div> : null;
}
const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
function Player({ doc, audio }: Parts) {
  if (!doc.audio.player || !audio.track) return null;
  const { track: t } = audio;
  return (
    <div className="pf-player">
      {t.cover ? <img src={t.cover} alt="" /> : <span className="pf-disc" data-on={audio.playing || undefined} />}
      <div>
        <b>{t.title || "Untitled"}</b>
        {t.artist && <span>{t.artist}</span>}
        <div className="pf-seek">
          <span>{mmss(audio.time)}</span>
          <input type="range" min={0} max={audio.length || 1} step={0.1} value={audio.time} onChange={(e) => audio.seek(+e.target.value)} aria-label="Position in song" style={{ "--p": `${(audio.time / (audio.length || 1)) * 100}%` } as CSSProperties} />
          <span>{mmss(audio.length)}</span>
        </div>
      </div>
      <div className="pf-keys">
        {audio.count > 1 && <button onClick={() => audio.go(-1)} aria-label="Previous song"><SkipBack size={16} fill="currentColor" /></button>}
        <button onClick={audio.toggle} aria-label={audio.playing ? "Pause" : "Play"}>{audio.playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button>
        {audio.count > 1 && <button onClick={() => audio.go(1)} aria-label="Next song"><SkipForward size={16} fill="currentColor" /></button>}
      </div>
    </div>
  );
}
const Banner = ({ doc }: Parts) => (doc.banner ? <div className="pf-banner" style={{ backgroundImage: `url("${doc.banner}")` }} /> : null);

// ---- layouts ----

function CardLayout(p: Parts) {
  return (
    <Panel doc={p.doc} info={p.info} className="pf-card">
      <Banner {...p} />
      <div className="pf-stack" data-banner={p.doc.banner ? "" : undefined}><Ava {...p} /><Head {...p} /><Bio {...p} /><Badges {...p} /><Links {...p} /><Widgets {...p} /><Player {...p} /><Facts {...p} /></div>
    </Panel>
  );
}
function TabsLayout(p: Parts) {
  const has = p.doc.widgets.length > 0;
  const [tab, setTab] = useState(p.doc.layout.first);
  useEffect(() => setTab(p.doc.layout.first), [p.doc.layout.first]);
  const at = has ? tab : "links";
  return (
    <>
      <Panel doc={p.doc} info={p.info} className="pf-tabs">
        <div className="pf-stack">
          <div className="pf-side"><Ava {...p} /><div><Head {...p} /><Bio {...p} /><Badges {...p} /></div></div>
          {has && (
            <div className="pf-tablist" role="tablist" data-at={at}>
              {(["links", "widgets"] as const).map((t) => <button key={t} role="tab" aria-selected={at === t} onClick={() => setTab(t)}>{t === "links" ? "Links" : "More"}</button>)}
            </div>
          )}
          <div className="pf-tabbody" role={has ? "tabpanel" : undefined} key={at}>{at === "links" ? <Links {...p} /> : <Widgets {...p} />}</div>
          <Facts {...p} />
        </div>
      </Panel>
      {p.doc.audio.player && p.audio.track && <Panel doc={p.doc} className="pf-slim"><Player {...p} /></Panel>}
    </>
  );
}
function BareLayout(p: Parts) {
  return <div className="pf-bare pf-in"><Ava {...p} /><Head {...p} /><Bio {...p} /><Badges {...p} /><Links {...p} /><Widgets {...p} /><Player {...p} /><Facts {...p} /></div>;
}
function BannerLayout(p: Parts) {
  return (
    <Panel doc={p.doc} info={p.info} className="pf-wide">
      <div className="pf-banner" style={p.doc.banner ? { backgroundImage: `url("${p.doc.banner}")` } : { background: `linear-gradient(100deg, ${p.doc.color.accent}, ${p.doc.bg.color2})` }} />
      <div className="pf-stack" data-banner="">
        <div className="pf-lead"><Ava {...p} /><Facts {...p} /></div>
        <Head {...p} />
        <div className="pf-cols" data-two={p.doc.widgets.length ? "" : undefined}>
          <div className="pf-stack"><Bio {...p} /><Badges {...p} /><Links {...p} /><Player {...p} /></div>
          <Widgets {...p} />
        </div>
      </div>
    </Panel>
  );
}
function FolioLayout(p: Parts) {
  const f = p.doc.folio;
  const hasMore = p.doc.widgets.length > 0 || (p.doc.audio.player && p.audio.track);
  return (
    <div className="pf-folio">
      <div>
        <Panel doc={p.doc} info={p.info}><Banner {...p} /><div className="pf-stack" data-banner={p.doc.banner ? "" : undefined}><Ava {...p} /><Head {...p} /><Bio {...p} /><Badges {...p} /><Links {...p} /><Facts {...p} /></div></Panel>
        {f.skills.filter(Boolean).length > 0 && <Panel doc={p.doc}><div className="pf-stack"><h2>Skills</h2><ul className="pf-skills">{f.skills.filter(Boolean).map((s, i) => <li key={i}>{s}</li>)}</ul></div></Panel>}
      </div>
      <div>
        {f.about && <Panel doc={p.doc}><div className="pf-stack"><h2>About me</h2><p className="pf-about">{f.about}</p></div></Panel>}
        {f.projects.length > 0 && (
          <Panel doc={p.doc}><div className="pf-stack"><h2>Projects</h2><div className="pf-projects">{f.projects.map((x) => {
            const url = safeUrl(x.url);
            const inner = <>{x.image && <img src={x.image} alt="" loading="lazy" />}<b>{x.title || "Untitled"}</b>{x.text && <span>{x.text}</span>}</>;
            return url ? <a key={x.id} href={url} target="_blank" rel="noopener noreferrer nofollow">{inner}</a> : <div key={x.id}>{inner}</div>;
          })}</div></div></Panel>
        )}
        {hasMore && <Panel doc={p.doc}><div className="pf-stack"><Widgets {...p} /><Player {...p} /></div></Panel>}
      </div>
    </div>
  );
}
