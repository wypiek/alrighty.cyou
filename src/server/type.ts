import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { decompress } from "wawoff2";
import { DATA } from "./db.ts";
import { fileById } from "./store.ts";

// Fonts for the banner renderer, which reads everything but the woff2 that pages use.

type Face = { name: string; data: ArrayBuffer; weight: 400 };
const ASSETS = join(process.cwd(), "src/assets"), FONTS = join(process.cwd(), "public/fonts");
const shelf = new Map<string, Promise<ArrayBuffer>>();

async function open(path: string): Promise<ArrayBuffer> {
  const raw = await readFile(/* turbopackIgnore: true */ path);
  const out = raw.subarray(0, 4).toString("latin1") === "wOF2" ? await decompress(raw) : raw;
  return new Uint8Array(out).buffer;
}
function kept(path: string) {
  let f = shelf.get(path);
  if (!f) {
    shelf.set(path, (f = open(path)));
    f.catch(() => shelf.delete(path));
  }
  return f;
}

/** The files that make up one of the fonts on offer, at the weight nearest to the one asked for. */
async function files(id: string, bold: boolean): Promise<string[]> {
  if (id === "rubik" || id === "commissioner") {
    const w = bold ? 700 : 400;
    return ["latin", "latin-ext", "cyrillic"].map((set) => join(ASSETS, `${id}-${set}-${w}-normal.woff2`));
  }
  const mine = (await readdir(FONTS)).map((f) => f.match(/^(.+)-(\d{3})(-ext)?\.woff2$/)).filter((m) => m?.[1] === id).map((m) => ({ file: m![0], w: +m![2] }));
  const w = Math[bold ? "max" : "min"](...mine.map((m) => m.w));
  return mine.filter((m) => m.w === w).map((m) => join(FONTS, m.file)).sort((a, b) => a.length - b.length);
}

/** A font under its own name, with Rubik behind it for letters it hasn't got. `own` is the page's uploaded font. */
export async function typeface(as: string, id: string, bold: boolean, own: string): Promise<{ family: string; faces: Face[] }> {
  const load = (paths: string[], get = kept) => Promise.all(paths.map(get));
  const chosen = await (async () => {
    if (id !== "custom") return load(await files(id, bold));
    const up = fileById(own.match(/^\/u\/([\w-]+)\./)?.[1] ?? "");
    return up ? load([join(DATA, "files", up.id)], open) : [];
  })().catch(() => []);
  const rest = id === "rubik" ? [] : await load(await files("rubik", bold));
  const faces = [...chosen, ...rest].map((data, i) => ({ name: `${as}${i}`, data, weight: 400 as const }));
  return { family: faces.map((f) => f.name).join(", "), faces };
}
/** How far each letter moves the pen, in ems, read from the font file. Null for letters it hasn't got. */
function widths(data: ArrayBuffer): (code: number) => number | null {
  const v = new DataView(data), at: Record<string, number> = {};
  for (let i = 0; i < v.getUint16(4); i++) at[String.fromCharCode(...new Uint8Array(data, 12 + i * 16, 4))] = v.getUint32(12 + i * 16 + 8);
  const em = v.getUint16(at.head + 18), full = v.getUint16(at.hhea + 34);
  let map = 0;
  for (let i = 0; i < v.getUint16(at.cmap + 2); i++) {
    const t = at.cmap + v.getUint32(at.cmap + 4 + i * 8 + 4);
    if (v.getUint16(t) === 4) map = t;
  }
  if (!map) return () => null;
  const x2 = v.getUint16(map + 6), ends = map + 14, starts = ends + x2 + 2, deltas = starts + x2, offsets = deltas + x2;
  return (code) => {
    for (let i = 0; i < x2; i += 2) {
      if (code > v.getUint16(ends + i)) continue;
      const from = v.getUint16(starts + i), off = v.getUint16(offsets + i);
      if (code < from) return null;
      const raw = off ? v.getUint16(offsets + i + off + (code - from) * 2) : code;
      const glyph = off && !raw ? 0 : (raw + v.getUint16(deltas + i)) & 0xffff;
      return glyph ? v.getUint16(at.hmtx + Math.min(glyph, full - 1) * 4) / em : null;
    }
    return null;
  };
}
/** The length of a line in ems, before any letter spacing. */
export function measure(faces: Face[], text: string): number {
  const read = faces.map((f) => { try { return widths(f.data); } catch { return () => null; } });
  return [...text].reduce((n, ch) => n + (read.reduce<number | null>((w, get) => { try { return w ?? get(ch.codePointAt(0)!); } catch { return w; } }, null) ?? 0.8), 0);
}
/** Fonts whose letters are drawn small or large for their size, next to Rubik. */
const LOOKS: Record<string, number> = { "press-start-2p": 0.66, unbounded: 0.86, silkscreen: 0.86, orbitron: 0.92, "permanent-marker": 0.92, "jetbrains-mono": 0.92, caveat: 1.25, vt323: 1.2, "sofia-sans-extra-condensed": 1.25, "pirata-one": 1.15, bangers: 1.1, "instrument-serif": 1.12 };
export const looks = (id: string) => LOOKS[id] ?? 1;
