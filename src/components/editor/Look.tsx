"use client";
import type { CSSProperties } from "react";
import type { Doc, Shape } from "@/lib/doc";
import { THEMES, themeVars } from "@/lib/themes";
import { KeyChoice } from "../keys";
import type { Patch } from "./Editor";

export function Look({ doc, patch }: { doc: Doc; patch: Patch }) {
  return (
    <section className="stack">
      <fieldset className="themes">
        <legend>Theme</legend>
        {THEMES.map((t) => (
          <label key={t.id} className="theme" style={themeVars(t) as CSSProperties}>
            <input type="radio" name="theme" className="sr-only" checked={doc.theme === t.id} onChange={() => patch({ theme: t.id })} />
            <span className="theme-desk" aria-hidden><i /><i /><i className="hot" /></span>
            <span>{t.name}</span>
          </label>
        ))}
      </fieldset>
      <h2>Key shape</h2>
      <KeyChoice<Shape> label="Key shape" value={doc.shape} onChange={(shape) => patch({ shape })}
        options={[{ value: "square", label: "Square" }, { value: "soft", label: "Soft" }, { value: "pill", label: "Pill" }]} />
    </section>
  );
}
