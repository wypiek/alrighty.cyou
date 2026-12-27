import assert from "node:assert/strict";
import { test } from "node:test";
import { THEMES } from "../src/lib/themes.ts";

function contrast(a: string, b: string) {
  const [x, y] = [a, b].map((hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  }).sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

for (const t of THEMES)
  test(`${t.name}: every label is readable`, () => {
    for (const [what, a, b] of [["page", t.ink, t.desk], ["key", t.key.text, t.key.cap], ["bright", t.bright.text, t.bright.cap], ["hover", t.hoverText, t.hover]] as const)
      assert.ok(contrast(a, b) >= 4.5, `${what} ${contrast(a, b).toFixed(2)}`);
  });
