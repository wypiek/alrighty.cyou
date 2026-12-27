"use client";
import { useState } from "react";
import type { Block, Shape } from "@/lib/doc";
import { THEMES } from "@/lib/themes";
import { BioPage } from "./BioPage";
import { KeyChoice } from "./keys";

const link = (id: string, title: string, note = "", bright = false): Block =>
  ({ id, type: "link", title, note, bright, url: "https://example.com/", hidden: false, from: null, until: null });
const BLOCKS: Block[] = [
  link("s-shop", "Shop the autumn glaze", "Restocked Thursday, 6 pm", true),
  link("s-class", "Book a wheel class"),
  { id: "s-head", type: "heading", text: "Elsewhere", hidden: false },
  link("s-insta", "Instagram"),
  link("s-mail", "Email me"),
];

export function Showcase() {
  const [theme, setTheme] = useState("lemon");
  const [shape, setShape] = useState<Shape>("soft");
  return (
    <div className="showcase">
      <div className="slab">
        <BioPage preview handle="nina" name="Nina Wójcik" bio="Bowls, mugs and the odd lamp. Studio in Gdańsk." theme={theme} shape={shape} avatar={null} hasContact blocks={BLOCKS} />
      </div>
      <div className="showcase-keys">
        <p>Change how the example looks:</p>
        <KeyChoice small label="Theme" value={theme} onChange={setTheme} options={THEMES.map((t) => ({ value: t.id, label: t.name }))} />
        <KeyChoice small label="Key shape" value={shape} onChange={setShape} options={[{ value: "square", label: "Square" }, { value: "soft", label: "Soft" }, { value: "pill", label: "Pill" }]} />
      </div>
    </div>
  );
}
