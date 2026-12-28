import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { CSSProperties, ReactNode } from "react";
import { hasFace, type Doc } from "@/lib/doc";
import { iconColor, platform } from "@/lib/platforms";
import { wantsWhite } from "@/profile/tone";
import { picture } from "./picture";

// The page's link buttons, drawn again for the banner. Its renderer knows a small part of CSS, so the
// materials in materials.css are redone here as SVG faces with the icon and label laid on top.

type LinkT = Doc["links"][number];
const parts = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = parts(a), y = parts(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const fade = (h: string, a: number) => `rgba(${parts(h).join(",")},${a})`;
/** Whether one colour can be made out on the other. */
export const far = (a: string, b: string) => { const y = parts(b); return parts(a).reduce((n, v, i) => n + Math.abs(v - y[i]), 0) > 110; };
const inkOn = (h: string) => (wantsWhite(h) ? "#ffffff" : "#14191a");
const brandInk = (h: string) => (wantsWhite(h, 0.3) ? "#ffffff" : "#14191a");
export const svgUrl = (s: string) => "data:image/svg+xml;base64," + Buffer.from(s).toString("base64");

export const W = 460;
const H = 84, B = 34; // the button, and room round it for shadows

/** One of the site's icons in a colour, or the picture someone uploaded instead. */
export async function icon(l: LinkT, color: string, size: number): Promise<string> {
  const own = l.icon && (await picture(l.icon, size * 2, size * 2, "contain"));
  if (own) return own;
  const id = platform(l.platform).id;
  return svgUrl((await readFile(join(process.cwd(), "public/icons", `${id}.svg`), "utf8")).replace("<svg", `<svg width="${size * 2}" height="${size * 2}" fill="${color}"`));
}

const GRAIN = `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.3 -.55"/></filter>`;
const ROUGH = `<filter id="r" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.5" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>`;
const blur = (id: string, n: number) => `<filter id="${id}" x="-40%" y="-90%" width="180%" height="280%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const down = (id: string, ...stops: [number, string, number?][]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
/** A hand-drawn box: corners that don't quite agree. */
const wobbly = (flip: boolean) => {
  const [a, b, c, d] = flip ? [[18, 60], [200, 12], [20, 58], [215, 14]] : [[200, 14], [20, 60], [190, 12], [18, 58]];
  return `M${a[0]} 0H${W - b[0]}Q${W} 0 ${W} ${b[1]}V${H - c[1]}Q${W} ${H} ${W - c[0]} ${H}H${d[0]}Q0 ${H} 0 ${H - d[1]}V${a[1]}Q0 0 ${a[0]} 0Z`;
};

type Look = { face?: string; ink: string; glyph?: string; chip?: "app" | "stuck"; turn?: number; center?: boolean; caps?: number; end?: ReactNode; pad?: [number, number]; hug?: CSSProperties; label?: CSSProperties; h?: number; bold?: boolean };

/** What one button is made of. `page` is the ink and paper of the banner itself. */
function look(d: Doc, l: LinkT, i: number, page: { ink: string; paper: string }): Look {
  const c = d.color, kind = d.layout.button, bright = l.bright, r = Math.min(d.layout.buttonRadius * 1.5, H / 2);
  const own = l.color || iconColor(l.platform), even = i % 2 === 1;
  const cap = bright ? c.accent : c.cap, ink = bright ? inkOn(c.accent) : c.capText;
  // An edge or line in the page's plate colour, unless the banner's background swallows it.
  const line = far(c.plate, page.paper) ? c.plate : page.ink;
  const box = (fill: string, more = "", rr = r) => `<rect width="${W}" height="${H}" rx="${rr}" fill="${fill}" ${more}/>`;
  const shadow = (color: string, dy: number, n: number, a: number, rr = r) => `<g filter="url(#s${n})">${`<rect y="${dy}" width="${W}" height="${H}" rx="${rr}" fill="${color}" fill-opacity="${a}"/>`}</g>`;

  switch (kind) {
    case "key":
      return { ink, center: true, face: `<rect y="11" width="${W}" height="${H}" rx="${r}" fill="${bright ? mix(c.accent, "#000000", 0.38) : c.plate}"/>${box(cap)}` };
    case "gloss": {
      const plate = bright ? mix(c.accent, "#000000", 0.45) : c.plate;
      return { ink, chip: "app", pad: [18, 24], face: `<defs>${blur("s8", 8)}${blur("s2", 2)}${down("g", [0, mix(cap, "#ffffff", 0.45)], [0.55, cap], [1, mix(cap, plate, 0.16)])}<clipPath id="c"><rect width="${W}" height="${H}" rx="${r}"/></clipPath></defs>${shadow(plate, 13, 8, 0.6)}${box("url(#g)")}<g clip-path="url(#c)" fill="none"><rect x="1" y="2" width="${W - 2}" height="${H + 6}" rx="${r}" stroke="#fff" stroke-width="3" stroke-opacity=".9" filter="url(#s2)"/><rect x="-2" y="-8" width="${W + 4}" height="${H + 8}" rx="${r}" stroke="${plate}" stroke-width="5" stroke-opacity=".35" filter="url(#s2)"/></g>` };
    }
    case "frost":
      return {
        ink: bright ? inkOn(c.accent) : c.capText, chip: "stuck", turn: 0, pad: [18, 26],
        end: bright ? undefined : <svg width="16" height="26" viewBox="0 0 16 26"><path d="M3 3l10 10L3 23" fill="none" stroke={c.capText} strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
        face: `<defs>${blur("s9", 9)}${down("g", ...(bright ? [[0, mix(c.accent, "#00c8ff", 0.2)], [1, mix(c.accent, "#000000", 0.24)]] as [number, string][] : [[0, c.cap, 0.86], [1, c.cap, 0.72]] as [number, string, number][]))}</defs>${shadow(bright ? c.accent : "#14283f", 12, 9, bright ? 0.6 : 0.3)}${box("url(#g)")}<rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="${Math.max(0, r - 1.5)}" fill="none" stroke="#fff" stroke-width="3" stroke-opacity="${bright ? 0.35 : 0.8}"/>`,
      };
    case "sticker": {
      const face = bright ? c.accent : mix(own, "#000000", 0.09), text = bright ? inkOn(c.accent) : brandInk(own), pill = (i + 1) % 4 === 3;
      return { ink: text, glyph: text, turn: pill ? -1 : [-3, 2.5, 1.5, 4][i % 4], bold: true, hug: { padding: "0 32px 0 24px", height: 80, border: `7px solid ${c.cap}`, borderRadius: pill ? 44 : r, backgroundColor: face, backgroundImage: "linear-gradient(125deg, rgba(255,255,255,.3), rgba(255,255,255,0) 36%, rgba(255,255,255,0) 62%, rgba(255,255,255,.16))", boxShadow: "0 3px 7px rgba(0,0,0,.45)" } };
    }
    case "tape":
      return { ink, turn: [-0.6, 0.7, 0, -0.6][i % 4], bold: true, caps: 0.15, label: { textShadow: "0 -1px 0 rgba(255,255,255,.5), 0 2px 1px rgba(0,0,0,.6)" }, hug: { padding: "0 32px 0 24px", height: 66, borderRadius: 3, backgroundColor: cap, backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.36), rgba(255,255,255,.16) 9%, rgba(255,255,255,0) 22%, rgba(0,0,0,0) 76%, rgba(0,0,0,.24) 94%)", boxShadow: "0 5px 9px rgba(0,0,0,.45)" } };
    case "stub": {
      const cut = `M6 0H${W - 6}Q${W} 0 ${W} 6V30a12 12 0 0 0 0 24V${H - 6}Q${W} ${H} ${W - 6} ${H}H6Q0 ${H} 0 ${H - 6}V54a12 12 0 0 0 0-24V6Q0 0 6 0Z`;
      const lines = Array.from({ length: 8 }, (_, n) => `M8 ${10 + n * 10}H${W - 8}`).join("");
      return { ink, pad: [38, 30], end: <div style={{ display: "flex", fontSize: 34, marginLeft: 26 }}>{String(i + 1).padStart(2, "0")}</div>, face: `<defs>${blur("s3", 3)}</defs><path d="${cut}" transform="translate(0 3)" filter="url(#s3)" fill-opacity=".3"/><path d="${cut}" fill="${cap}"/><path d="${lines}" stroke="${ink}" stroke-opacity=".05" stroke-width="1.5"/><path d="M${W - 92} 8V${H - 8}" stroke="${ink}" stroke-opacity=".42" stroke-width="3" stroke-dasharray="8 6"/>` };
    }
    case "bevel":
      return { ink, face: `${box(cap, "", 0)}<g fill="none" stroke-width="3"><path d="M1.5 ${H}V1.500H${W}" stroke="#fff"/><path d="M0 ${H - 1.5}H${W - 1.5}V0" stroke="#0a0a0a"/><path d="M4.500 ${H - 3}V4.500H${W - 3}" stroke="${mix(cap, "#ffffff", 0.45)}"/><path d="M3 ${H - 4.5}H${W - 4.5}V3" stroke="${mix(cap, "#000000", 0.34)}"/></g>` };
    case "patch": {
      const [cloth, text] = bright || i % 3 === 2 ? [c.accent, inkOn(c.accent)] : i % 3 === 1 ? [c.hover, c.hoverText] : [c.cap, c.capText];
      return { ink: text, turn: even ? 0.8 : -0.7, pad: [34, 30], face: `<defs>${blur("s4", 4)}${GRAIN}<pattern id="w" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 6 0" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><path d="M0 0 6 6" stroke="#000" stroke-opacity=".14" stroke-width="2"/></pattern><clipPath id="c"><rect width="${W}" height="${H}" rx="${r}"/></clipPath></defs>${shadow("#000000", 6, 4, 0.5)}${box(cloth)}${box("url(#w)")}<g clip-path="url(#c)"><rect width="${W}" height="${H}" filter="url(#n)" opacity=".28"/></g><rect x="10" y="11" width="${W - 20}" height="${H - 20}" rx="${Math.max(0, r - 8)}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="4" stroke-dasharray="13 8"/><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="${Math.max(0, r - 8)}" fill="none" stroke="${c.plate}" stroke-width="4" stroke-dasharray="13 8"/>` };
    }
    case "ink":
      return { ink, face: `<defs><pattern id="d" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.500" cy="4.500" r="2.700" fill="${c.plate}"/></pattern></defs><path d="${wobbly(even)}" transform="translate(13 13)" fill="url(#d)"/><path d="${wobbly(even)}" fill="${cap}" stroke="${c.plate}" stroke-width="5"/>` };
    case "rack": {
      // On this one the bright button keeps its face and has its lamp on.
      const lamp = bright ? `<circle cx="${W - 38}" cy="42" r="26" fill="${c.plate}" fill-opacity=".7" filter="url(#s6)"/><circle cx="${W - 38}" cy="42" r="12" fill="#050505"/><circle cx="${W - 38}" cy="42" r="9" fill="${c.plate}"/><circle cx="${W - 41}" cy="39" r="4" fill="#fff" fill-opacity=".85"/>` : `<circle cx="${W - 38}" cy="42" r="12" fill="#050505"/><circle cx="${W - 38}" cy="42" r="9" fill="${mix(c.plate, "#000000", 0.66)}"/><circle cx="${W - 41}" cy="39" r="2.500" fill="#fff" fill-opacity=".4"/>`;
      return { ink: c.capText, caps: 0.07, pad: [24, 70], label: { textShadow: "0 1px 1px rgba(0,0,0,.5)" }, face: `<defs>${blur("s6", 6)}${down("g", [0, mix(c.cap, "#ffffff", 0.13)], [0.55, c.cap], [1, mix(c.cap, "#000000", 0.24)])}</defs><rect x="-6" y="-6" width="${W + 12}" height="${H + 14}" rx="${r + 6}" fill="#fff" fill-opacity=".16"/><rect x="-5" y="-5" width="${W + 10}" height="${H + 11}" rx="${r + 5}" fill="#0b0c0d"/>${box("url(#g)")}<path d="M${r} 1H${W - r}" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>${lamp}` };
    }
    case "neon": {
      const tube = bright ? c.accent : even ? c.hover : c.plate, hot = mix(tube, "#ffffff", 0.72);
      const ring = (sw: number, color: string, more = "") => `<rect width="${W}" height="${H}" rx="${r}" fill="none" stroke="${color}" stroke-width="${sw}" ${more}/>`;
      const clip = [W * 0.16, W * 0.84 - 13].map((x) => `<rect x="${x}" y="-9" width="13" height="18"/><rect x="${x}" y="${H - 9}" width="13" height="18"/>`).join("");
      return { ink: hot, glyph: hot, label: { textShadow: `0 0 8px ${tube}, 0 0 22px ${tube}` }, face: `<defs>${blur("s4", 4)}${blur("s12", 12)}</defs>${box("#05060a", 'fill-opacity=".45"')}${ring(16, tube, 'filter="url(#s12)" stroke-opacity=".85"')}${ring(9, tube, 'filter="url(#s4)"')}${ring(5, mix(tube, "#ffffff", 0.64))}<g fill="#0c0d10">${clip}</g>` };
    }
    case "chalk": {
      const stick = bright && far(c.accent, page.paper) ? c.accent : line;
      return { ink: bright ? stick : page.ink, center: true, face: `<defs>${ROUGH}</defs><path d="${wobbly(even)}" fill="none" stroke="${stick}" stroke-width="6" filter="url(#r)"/>` };
    }
    case "draft":
      return { ink: page.ink, end: <div style={{ display: "flex", fontSize: 23, marginLeft: 20, opacity: 0.85 }}>{`fig. ${i + 1}`}</div>, face: `<defs><pattern id="h" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M-2 2 2-2M0 17 17 0M15 19 19 15" stroke="${line}" stroke-opacity=".4" stroke-width="2"/></pattern></defs>${bright ? box("url(#h)", "", 0) : ""}<path d="M-13 0H${W + 13}M-13 ${H}H${W + 13}M0-13V${H + 13}M${W}-13V${H + 13}" stroke="${line}" stroke-width="2.500"/>` };
    case "print":
      return { ink: bright ? page.paper : page.ink, glyph: bright ? page.paper : undefined, bold: true, caps: 0.0001, h: 58, pad: bright ? [14, 14] : [2, 2], hug: { width: W, backgroundColor: bright ? page.ink : "transparent" }, end: <div style={{ display: "flex", flex: 1, alignItems: "center", fontSize: 26 }}><div style={{ display: "flex", flex: 1, height: 6, margin: "16px 14px 0", overflow: "hidden", opacity: 0.55 }}><img src={svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="6"><path d="M3 3H${W}" stroke="${bright ? page.paper : page.ink}" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 10"/></svg>`)} width={W} height={6} style={{ flexShrink: 0 }} alt="" /></div>open</div> };
    default: {
      // Flat: a tint of the lettering, or the accent.
      const solid = bright || c.swap;
      return { ink: solid ? inkOn(c.accent) : page.ink, face: box(solid ? c.accent : page.ink, solid ? "" : 'fill-opacity=".11"') };
    }
  }
}

/** One link, as the button it is on the page. */
export async function button(d: Doc, l: LinkT, i: number, page: { ink: string; paper: string }, label: string, type: { bold: string; size: number }) {
  const L = look(d, l, i, page), own = l.color || iconColor(l.platform), chip = L.chip, h = L.h ?? H;
  const flat = d.layout.button === "flat", behind = hasFace(d.layout.button) ? (l.bright ? d.color.accent : d.color.cap) : page.paper;
  const wished = L.glyph ?? (chip ? brandInk(own) : l.color || (l.bright || (!flat && d.color.mono) ? L.ink : d.color.mono ? d.color.icon : iconColor(l.platform)));
  const glyph = chip || L.glyph || far(wished, behind) ? wished : L.ink;
  const size = chip ? 34 : 33, img = <img src={await icon(l, glyph, size)} width={size} height={size} style={{ flexShrink: 0, ...(l.icon && { borderRadius: 7 }) }} alt="" />;
  const app = { display: "flex", alignItems: "center", justifyContent: "center", width: 58, height: 58, flexShrink: 0, borderRadius: 18, backgroundImage: `linear-gradient(160deg, ${mix(own, "#ffffff", 0.34)}, ${own} 52%, ${mix(own, "#000000", 0.2)})`, boxShadow: "0 5px 9px rgba(0,0,0,.28)" } as const;
  const tall = 30 * type.size * (L.caps ? 0.92 : 1);
  return (
    <div key={l.id} style={{ display: "flex", position: "relative", ...(L.hug && !L.hug.width ? {} : { width: W }), maxWidth: W, height: h, alignItems: "center", justifyContent: L.center ? "center" : "flex-start", gap: 18, padding: `0 ${L.pad?.[1] ?? 24}px 0 ${L.pad?.[0] ?? 24}px`, color: L.ink, ...L.hug, ...(L.turn && { transform: `rotate(${L.turn}deg)` }) }}>
      {L.face && <img src={svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * B}" height="${H + 2 * B}" viewBox="${-B} ${-B} ${W + 2 * B} ${H + 2 * B}">${L.face}</svg>`)} width={W + 2 * B} height={H + 2 * B} style={{ position: "absolute", left: -B, top: -B }} alt="" />}
      {chip ? <div style={{ ...app, ...(chip === "stuck" && { border: "5px solid #ffffff", transform: `rotate(${i % 2 ? 5 : -6}deg)` }) }}>{img}</div> : img}
      <div style={{ display: "block", minWidth: 0, ...(!L.center && !L.hug && { flex: 1 }), lineClamp: 1, fontFamily: type.bold, fontSize: tall, lineHeight: 1.3, letterSpacing: L.caps ? tall * L.caps : 0, ...L.label }}>{L.caps ? label.toUpperCase() : label}</div>
      {L.end}
      {L.center && d.layout.button === "key" && <div style={{ display: "flex", width: 33, flexShrink: 0 }} />}
    </div>
  );
}

/** A link that is only an icon on the page. */
export async function mark(d: Doc, l: LinkT, i: number, page: { ink: string; paper: string }) {
  const kind = d.layout.button, own = l.color || iconColor(l.platform), size = 38, k = i % 2 ? 1 : -1;
  const tile: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", width: 66, height: 66, flexShrink: 0 };
  const draw = async (color: string) => <img src={await icon(l, color, size)} width={size} height={size} style={l.icon ? { borderRadius: 8 } : {}} alt="" />;
  if (kind === "gloss") return <div key={l.id} style={{ ...tile, borderRadius: 21, backgroundImage: `linear-gradient(160deg, ${mix(own, "#ffffff", 0.34)}, ${own} 52%, ${mix(own, "#000000", 0.2)})`, boxShadow: "0 7px 12px rgba(0,0,0,.28)" }}>{await draw(brandInk(own))}</div>;
  if (kind === "sticker") return <div key={l.id} style={{ ...tile, borderRadius: 33, backgroundColor: own, border: `5px solid ${d.color.cap}`, boxShadow: "0 3px 6px rgba(0,0,0,.4)", transform: `rotate(${k * 7}deg)` }}>{await draw(brandInk(own))}</div>;
  const wished = l.color || (d.color.mono ? d.color.icon : iconColor(l.platform));
  if (kind === "frost") return <div key={l.id} style={{ ...tile, borderRadius: 33, backgroundColor: fade(d.color.cap, 0.8), border: "2px solid rgba(255,255,255,.8)", boxShadow: "0 7px 14px rgba(20,40,80,.28)" }}>{await draw(far(wished, d.color.cap) ? wished : d.color.capText)}</div>;
  return <div key={l.id} style={{ display: "flex" }}>{await draw(far(wished, page.paper) ? wished : page.ink)}</div>;
}
