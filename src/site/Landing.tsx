"use client";

import { useState } from "react";
import { Preview } from "@/profile/Preview";
import { emptyDoc, parseDoc, type BG_EFFECTS, type Doc } from "@/lib/doc";
import { Site } from "./Brand";
import { Claim } from "./Claim";
import { Keyboard } from "./Keyboard";
import { Keys } from "./Keys";

const link = (id: string, label: string, more = {}) => ({ id, platform: "website", value: "https://alrighty.cyou", label, ...more });
/** The person on the example page. Only the look goes along when someone signs up. */
const NINA = parseDoc({
  name: "Nina Wójcik", bio: { lines: ["Bowls, mugs and the odd lamp. Studio in Gdańsk."] }, show: { views: false, share: false },
  links: [link("shop", "Shop the autumn glaze", { note: "Restocked Thursday, 6 pm", bright: true }), link("class", "Book a wheel class"), link("insta", "Instagram", { platform: "instagram" }), link("mail", "Email me", { platform: "email", value: "nina@example.com" })],
});
const START = parseDoc({ bg: { color: "#ffd62e", effectColor: "#1d1a00" }, color: { accent: "#1d1a00", text: "#1d1a00", muted: "#4a4100", icon: "#1d1a00", cap: "#ffffff", capText: "#1d1a00", plate: "#1d1a00", hover: "#ff7a59", hoverText: "#1d1a00" } });
const SHAPES = [["3", "Square"], ["16", "Soft"], ["32", "Pill"]] as const;
const MOVES: [(typeof BG_EFFECTS)[number], string][] = [["none", "Still"], ["bubbles", "Bubbles"], ["snow", "Snow"], ["rain", "Rain"], ["stars", "Stars"]];

export function Landing({ signedIn }: { signedIn: boolean }) {
  const [name, setName] = useState("");
  const [look, setLook] = useState<Doc>(START);
  const [touched, setTouched] = useState(false);
  const change = <K extends "bg" | "color" | "layout">(key: K, v: Partial<Doc[K]>) => { setTouched(true); setLook((d) => ({ ...d, [key]: { ...d[key], ...v } })); };
  const go = () => {
    if (touched) localStorage.setItem("alrighty-draft", JSON.stringify({ ...emptyDoc(), bg: look.bg, color: look.color, layout: look.layout }));
    location.href = "/signup" + (name ? "?name=" + encodeURIComponent(name) : "");
  };
  const tints = [["Page", look.bg.color, (c: string) => change("bg", { color: c })], ["Keys", look.color.cap, (c: string) => change("color", { cap: c })], ["Plates", look.color.plate, (c: string) => change("color", { plate: c })], ["Bright key", look.color.accent, (c: string) => change("color", { accent: c })], ["Words", look.color.text, (c: string) => change("color", { text: c })]] as const;
  return (
    <Site signedIn={signedIn}>
      <main>
        <section className="hero">
          <div className="hero-words">
            <h1 className="big">Put everything you do under one name.</h1>
            <p>A page for your links, your music and the rest of it, at an address people can remember. Change any part of how it looks. We don’t ask for your email.</p>
            <Claim name={name} setName={setName} go={go} />
          </div>
          <div className="slab"><Preview doc={{ ...look, name: NINA.name, bio: NINA.bio, links: NINA.links, show: NINA.show }} info={{ handle: "nina", uid: 1, created: 0, views: 0, badges: [] }} title="Example page" /></div>
          <div className="tryout">
            <p>Change how the example looks:</p>
            <div className="tints">{tints.map(([label, value, set]) => <label key={label}><span className="swatch" style={{ "--c": value } as React.CSSProperties}><input type="color" value={value} onChange={(e) => set(e.target.value)} /></span>{label}</label>)}</div>
            <Keys small quiet label="Key shape" value={String(look.layout.buttonRadius)} set={(v) => change("layout", { buttonRadius: +v })} options={SHAPES} />
            <Keys small quiet label="Moving background" value={look.bg.effect} set={(v) => change("bg", { effect: v as Doc["bg"]["effect"] })} options={MOVES} />
          </div>
        </section>
        <section className="features"><h2 className="big">Press a key to see what it does.</h2><Keyboard /></section>
      </main>
    </Site>
  );
}
