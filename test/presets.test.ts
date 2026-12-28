import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDoc } from "../src/lib/doc.ts";
import { applyPreset, newDoc, PRESETS, presetOf } from "../src/lib/presets.ts";

const lum = (c: number[]) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const contrast = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("presets only use settings that exist", () => {
  for (const p of PRESETS) {
    const doc = parseDoc(p.look) as unknown as Record<string, Record<string, unknown>>;
    for (const [part, values] of Object.entries(p.look)) for (const [key, v] of Object.entries(values)) assert.equal(doc[part][key], v, `${p.id} ${part}.${key}`);
  }
});

test("a preset changes the look and nothing else, and is recognised until something changes", () => {
  const mine = parseDoc({ name: "Ada", avatar: "/u/abcdefghij.png", bio: { lines: ["hi"] }, links: [{ id: "a", platform: "github", value: "ada" }], bg: { media: "/u/backdrop123.jpg", fit: "contain" }, font: { custom: "/u/fontfile12.ttf" }, cursor: { image: "/u/pointer123.png" }, enter: { on: true, text: "come in" }, audio: { volume: 12 } });
  for (const p of PRESETS) {
    const next = applyPreset(mine, p);
    for (const k of ["name", "avatar", "bio", "links", "widgets", "enter", "audio", "badges", "meta"] as const) assert.deepEqual(next[k], mine[k]);
    assert.deepEqual([next.bg.media, next.bg.fit], [mine.bg.media, mine.bg.fit]);
    assert.equal(next.font.custom, mine.font.custom);
    assert.equal(next.cursor.image, mine.cursor.image);
    assert.equal(presetOf(next)?.id, p.id);
    assert.equal(presetOf({ ...next, layout: { ...next.layout, gap: 31 } }), undefined);
  }
});

test("new pages start in Nocturne", () => {
  assert.equal(presetOf(newDoc("Ada"))?.id, "nocturne");
  assert.equal(newDoc("Ada").name, "Ada");
});

test("every preset is easy to read", () => {
  for (const p of PRESETS) {
    const d = parseDoc(p.look), card = d.layout.kind !== "bare" && d.card.show ? d.card.opacity / 100 : 0;
    for (const under of d.bg.gradient ? [d.bg.color, d.bg.color2] : [d.bg.color]) {
      const back = rgb(under).map((v, i) => v + (rgb(d.card.color)[i] - v) * card);
      for (const ink of [d.color.text, d.color.muted]) assert.ok(contrast(rgb(ink), back) >= 4.5, `${p.id} ${ink} on ${back}`);
    }
    if (d.layout.button === "key") { assert.ok(contrast(rgb(d.color.capText), rgb(d.color.cap)) >= 4.5, p.id); assert.ok(contrast(rgb(d.color.hoverText), rgb(d.color.hover)) >= 4.5, p.id); }
  }
});
