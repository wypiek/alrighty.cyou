"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GlassThemeProvider } from "@/components/liquikit/glass";
import { GlossButton } from "@/components/ui/gloss-button";
import { LiquidGlass } from "@/components/ui/liquid-glass";
import { BG_EFFECTS, BORDER_FX, FONTS, NAME_EFFECTS, parseDoc, type Doc } from "@/lib/doc";
import { SAMPLE } from "@/lib/sample";
import { Name } from "@/profile/Name";
import { Preview } from "@/profile/Preview";
import { fontStack } from "@/profile/ProfileView";
import { Glyph } from "@/profile/Widgets";
import { Color, Range, Seg, Tiles, Toggle } from "@/dash/ui";
import { Bar, Brand } from "./Brand";
import { useFree } from "./Claim";
import { PRICES } from "./prices";
import "@/profile/profile.css";
import "@/dash/dash.css";
import "./landing.css";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1).replace("-", " ");
const opts = (l: readonly string[], n: Record<string, string> = {}) => l.map((v) => [v, n[v] ?? cap(v)] as const);
const clean = (s: string) => s.replace(/\s/g, "").slice(0, 24);

export function Landing({ signedIn }: { signedIn: boolean }) {
  const [name, setName] = useState("");
  const [doc, setDoc] = useState<Doc>(START);
  const [touched, setTouched] = useState(false);
  const change: Set = (key, v) => { setTouched(true); setDoc((d) => parseDoc({ ...d, [key]: { ...(d[key] as object), ...(v as object) } })); };
  const claim = () => {
    // Whatever was built here goes along to the new account.
    if (touched) localStorage.setItem("alrighty-draft", JSON.stringify(doc));
    location.href = "/signup" + (name ? "?name=" + encodeURIComponent(name) : "");
  };
  return (
    <GlassThemeProvider theme="dark">
      <div className="land">
        <Hero {...{ name, setName, claim, signedIn }} />
        <Build doc={doc} change={change} name={name} />
        <Names name={name} setName={setName} />
        <Receipt />
        <section className="close">
          <h2 className="flared">Take your name<br />before somebody else does.</h2>
          <ClaimField name={name} setName={setName} claim={claim} />
          <footer><Brand /><nav><Link href="/templates">Templates</Link><Link href="/leaderboard">Leaderboard</Link><Link href="/privacy">Privacy</Link><Link href="/login">Sign in</Link></nav></footer>
        </section>
      </div>
    </GlassThemeProvider>
  );
}
const START = parseDoc({ bg: { color: "#1a43c4", color2: "#ff8a5c", angle: 155, effect: "bubbles", effectColor: "#ffe08a" }, card: { color: "#0b1b52", opacity: 38, blur: 22, radius: 34 }, color: { accent: "#ffd23f", muted: "#cfdcff" }, nameFx: { kind: "gradient", color: "#ffffff", color2: "#ffd23f" } });
type Set = <K extends "bg" | "card" | "color" | "font" | "nameFx" | "layout" | "cursor">(key: K, v: Partial<Doc[K]>) => void;
type NameProps = { name: string; setName: (s: string) => void };

function ClaimField({ name, setName, claim }: NameProps & { claim: () => void }) {
  const free = useFree(name);
  return (
    <form className="claim" onSubmit={(e) => { e.preventDefault(); claim(); }}>
      <div className="claim-box">
        <label><span>alrighty.cyou/</span><input value={name} onChange={(e) => setName(clean(e.target.value))} placeholder="yourname" aria-label="The name you want" autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
        <GlossButton type="submit" size="lg">Claim it</GlossButton>
      </div>
      <p aria-live="polite">{name && free ? free.problem ?? `${name} is free. It’s yours if you want it.` : "Free, and no email needed."}</p>
    </form>
  );
}

function Hero({ name, setName, claim, signedIn }: NameProps & { claim: () => void; signedIn: boolean }) {
  const stage = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  return (
    <section className="hero" ref={stage}>
      <Bar signedIn={signedIn} />
      <div className="hero-word" aria-hidden>alrighty</div>
      <motion.div className="hero-card" drag dragConstraints={stage} dragElastic={0.12} dragMomentum={!still} whileDrag={{ cursor: "grabbing" }} aria-hidden>
        <LiquidGlass className="hero-glass" bezel={34} frost={1} tint="rgb(255 255 255 / .7)">
          <span className="hero-face">{([...name][0] ?? "y").toUpperCase()}</span>
          <b className="flared">{name || "yourname"}</b>
          <span>alrighty.cyou/{name || "yourname"}</span>
          <div className="hero-links">{["discord", "spotify", "youtube", "github", "tiktok", "steam"].map((p) => <Glyph key={p} id={p} size={26} />)}</div>
        </LiquidGlass>
      </motion.div>
      <div className="hero-say">
        <h1>One page for your links, your music and whatever else you’re into. Make it look however you like.</h1>
        <ClaimField name={name} setName={setName} claim={claim} />
      </div>
    </section>
  );
}

function Build({ doc, change, name }: { doc: Doc; change: Set; name: string }) {
  const shown = { ...doc, name: doc.name || name || "yourname", bio: { ...doc.bio, lines: doc.bio.lines.length ? doc.bio.lines : ["Everything here can change."] }, links: doc.links.length ? doc.links : SAMPLE };
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" });
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  return (
    <section className="build" ref={box}>
      <div className="build-head"><h2 className="flared">Go on, change something.</h2><p>These are the real controls, or a few of them. There are well over a hundred once you’re in, and whatever you make here comes with you when you sign up.</p></div>
      <div className="build-body">
        <div className="build-panel">
          <Tiles label="Background effect" value={doc.bg.effect} set={(v) => change("bg", { effect: v as never })} options={opts(BG_EFFECTS, { rays: "Side rays" })} />
          <div className="two"><Color label="Background" value={doc.bg.color} set={(v) => change("bg", { color: v })} /><Color label="Effect" value={doc.bg.effectColor} set={(v) => change("bg", { effectColor: v })} /></div>
          <div className="two"><Color label="Card" value={doc.card.color} set={(v) => change("card", { color: v })} /><Color label="Text" value={doc.color.text} set={(v) => change("color", { text: v })} /></div>
          <Range label="Card opacity" value={doc.card.opacity} unit="%" set={(v) => change("card", { opacity: v })} />
          <Range label="Roundness" value={doc.card.radius} max={60} unit=" px" set={(v) => change("card", { radius: v })} />
          <Toggle label="Liquid glass" on={doc.card.glass} set={(v) => change("card", { glass: v })} />
          <Tiles label="Animated border" value={doc.card.borderFx} set={(v) => change("card", { borderFx: v as never })} options={opts(BORDER_FX, { twin: "Two beams" })} />
          <Seg label="Line things up" value={doc.layout.align} set={(v) => change("layout", { align: v as never })} options={opts(["left", "center", "right"], { center: "Centre" })} />
          <Tiles label="Name font" value={doc.font.nameFamily} set={(v) => change("font", { nameFamily: v })} options={FONTS.filter(([v]) => v !== "custom")} render={(v, l) => <span style={{ fontFamily: fontStack(v) }}>{l}</span>} />
        </div>
        <div className="build-view">{near && <Preview doc={shown} info={{ handle: name || "yourname", uid: 1, created: Date.UTC(2026, 11, 1), views: 0, badges: [] }} />}</div>
      </div>
    </section>
  );
}

const TONES = [["#ffffff", "#ffd23f"], ["#ffd23f", "#ff7a3d"], ["#8fd0ff", "#ffffff"], ["#ff9d8a", "#ffd9d2"], ["#9df0c0", "#4fd1ff"]];
function Names({ name, setName }: NameProps) {
  const text = name || "yourname";
  return (
    <section className="names">
      <div className="names-head"><h2 className="flared">Your name, {NAME_EFFECTS.length} ways.</h2><label>Try yours<input className="in" value={name} placeholder="yourname" onChange={(e) => setName(clean(e.target.value))} autoCapitalize="none" spellCheck={false} /></label></div>
      <ul>
        {NAME_EFFECTS.map((k, i) => <li key={k} style={{ "--ns": "clamp(30px, 5.4vw, 74px)", "--name-font": fontStack(["commissioner", "unbounded", "fredoka", "syne", "bricolage-grotesque"][i % 5]), "--name-w": 700, "--g-name": "0px", "--glow": "transparent" } as React.CSSProperties}><Name text={text} fx={{ kind: k, color: TONES[i % 5][0], color2: TONES[i % 5][1], at: false }} /><small>{k === "none" ? "Plain" : cap(k)}</small></li>)}
      </ul>
    </section>
  );
}

function Receipt() {
  return (
    <section className="bill">
      <div className="bill-head"><h2 className="flared">What it costs</h2><p>Other sites like this keep the good parts behind a subscription. Here’s every part, and the price of each.</p></div>
      <div className="bill-paper">
        {PRICES.map(([title, items]) => <div key={title}><h3>{title}</h3><ul>{items.map((i) => <li key={i}><span>{i}</span><i aria-hidden /><b>0.00</b></li>)}</ul></div>)}
        <p className="bill-total flared"><span>Total</span><span>0.00</span></p>
      </div>
    </section>
  );
}
