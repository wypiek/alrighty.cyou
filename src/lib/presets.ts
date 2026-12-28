import { applyPieces, emptyDoc, parseDoc, PIECES, type Doc, type Piece } from "./doc.ts";

// Ready-made looks. Each is only a starting point: it fills in the same settings the editor has,
// and anything left out uses the default. None of them carry pictures or anyone's words.

type Look = { [K in "layout" | "bg" | "card" | "color" | "font" | "nameFx" | "glow" | "cursor"]?: Partial<Doc[K]> };
export type Preset = { id: string; name: string; look: Look };

/** The first one is what new pages start with. */
export const PRESETS: Preset[] = [
  {
    id: "nocturne", name: "Nocturne", look: {
      layout: { kind: "card", align: "center", place: "middle", button: "flat", avatarRadius: 50 },
      bg: { color: "#0d1220", color2: "#27355c", gradient: true, effect: "rain", effectColor: "#9fc3ff" },
      card: { color: "#ffffff", opacity: 8, blur: 14, border: 1, borderColor: "#ffffff", borderOpacity: 18 },
      color: { accent: "#9fc3ff", text: "#eef3ff", muted: "#a9b6d4", icon: "#eef3ff" },
    },
  },
  { id: "mint", name: "Mint desk", look: {} },
  {
    id: "blossom", name: "Blossom", look: {
      layout: { kind: "card", align: "center", place: "middle", avatarRadius: 50, buttonRadius: 24 },
      bg: { color: "#ffd3e0", color2: "#fff0d9", gradient: true, effect: "petals", effectColor: "#e8628f", amount: 35 },
      card: { color: "#fff7fa", border: 0, radius: 36, shadow: 20 },
      color: { accent: "#e8477c", text: "#4a1029", muted: "#86405c", icon: "#4a1029", cap: "#ffe0ea", capText: "#4a1029", plate: "#d9557f", hover: "#ffc24d", hoverText: "#4a1029" },
      font: { family: "fredoka", nameFamily: "fredoka", nameSize: 40 },
    },
  },
  {
    id: "terminal", name: "Terminal", look: {
      layout: { button: "flat", buttonRadius: 0, avatarRadius: 0, place: "middle" },
      bg: { color: "#07100a", effect: "scanlines", effectColor: "#39d977", amount: 25 },
      color: { accent: "#39d977", text: "#8dffb5", muted: "#4fbf7b", icon: "#8dffb5" },
      font: { family: "vt323", nameFamily: "vt323", size: 21, nameSize: 56 },
      nameFx: { kind: "typewriter", color: "#8dffb5", color2: "#39d977" },
      glow: { name: 35, color: "#39d977" },
    },
  },
  {
    id: "highlighter", name: "Highlighter", look: {
      layout: { buttonRadius: 4, avatarRadius: 4 },
      bg: { color: "#ffe334" },
      color: { accent: "#ff4fa0", text: "#111111", muted: "#4a4300", icon: "#111111", cap: "#ffffff", capText: "#111111", plate: "#111111", hover: "#111111", hoverText: "#ffe334" },
      font: { family: "commissioner", nameFamily: "unbounded", nameSize: 38 },
      cursor: { click: "burst", clickColor: "#111111" },
    },
  },
  {
    id: "snowed-in", name: "Snowed in", look: {
      layout: { kind: "banner", align: "center", place: "middle", avatarRadius: 50 },
      bg: { color: "#7fa6c4", color2: "#dcebf5", gradient: true, angle: 180, effect: "snow", effectColor: "#ffffff" },
      card: { color: "#f7fbfe", border: 0, radius: 24, shadow: 25 },
      color: { accent: "#1c5f94", text: "#102a3e", muted: "#46647a", icon: "#1c5f94", cap: "#e1eef7", capText: "#102a3e", plate: "#5b8bb0", hover: "#1c5f94", hoverText: "#ffffff" },
      font: { family: "lexend", nameFamily: "lexend" },
    },
  },
  {
    id: "arcade", name: "Arcade", look: {
      layout: { align: "center", place: "middle", buttonRadius: 0, avatarRadius: 0 },
      bg: { color: "#1c1048", effect: "stars", effectColor: "#ffe66b", amount: 60 },
      color: { accent: "#ff4d8d", text: "#ffffff", muted: "#b9aef0", icon: "#5ee7ff", cap: "#5ee7ff", capText: "#140a38", plate: "#1b7fa6", hover: "#ffe66b", hoverText: "#140a38" },
      font: { family: "silkscreen", nameFamily: "press-start-2p", size: 16, nameSize: 26 },
      cursor: { effect: "dots", color: "#ffe66b", click: "sparks", clickColor: "#ff4d8d" },
    },
  },
  {
    id: "northern", name: "Northern lights", look: {
      layout: { kind: "card", align: "center", place: "middle", button: "flat", avatarRadius: 50, buttonRadius: 20 },
      bg: { color: "#03141a", effect: "aurora", effectColor: "#1f8f78", amount: 55, speed: 60 },
      card: { color: "#03141a", opacity: 45, glass: true, blur: 10, radius: 32, border: 1, borderColor: "#c8fff0", borderOpacity: 25 },
      color: { accent: "#7df0cf", text: "#effffa", muted: "#acd3c8", icon: "#effffa" },
      font: { family: "commissioner", nameFamily: "syne", nameSize: 42 },
    },
  },
  {
    id: "campfire", name: "Campfire", look: {
      layout: { kind: "card", place: "middle", avatarRadius: 24 },
      bg: { color: "#1d0f0a", color2: "#5a2413", gradient: true, angle: 180, effect: "fireflies", effectColor: "#ffb347" },
      card: { color: "#2b150d", border: 2, borderColor: "#8a3d1e", radius: 20, borderFx: "beam", borderFxColor: "#ff8a3c", borderFxColor2: "#ffd36b" },
      color: { accent: "#ff8a3c", text: "#ffeedd", muted: "#d9a98a", icon: "#ffb56b", cap: "#ffb56b", capText: "#2b150d", plate: "#a34a1c", hover: "#ffe0a3", hoverText: "#2b150d" },
      font: { family: "rubik", nameFamily: "bricolage-grotesque", nameSize: 40 },
    },
  },
  {
    id: "newsprint", name: "Newsprint", look: {
      layout: { button: "flat", buttonRadius: 0, avatarRadius: 0, width: 540 },
      bg: { color: "#dcdedb", effect: "grain", effectColor: "#000000", amount: 25 },
      color: { accent: "#b3121d", text: "#161616", muted: "#4c4f4c", icon: "#161616" },
      font: { family: "special-elite", nameFamily: "playfair-display", nameSize: 58 },
    },
  },
];

const TAKES = (Object.keys(PIECES) as Piece[]).filter((p) => p !== "audio");

/** Puts a preset on a page. It only changes how the page looks: everything written or uploaded stays, a background picture included. */
export function applyPreset(doc: Doc, preset: Preset): Doc {
  const next = applyPieces(doc, parseDoc(preset.look), TAKES);
  return {
    ...next, enter: doc.enter, bg: { ...next.bg, media: doc.bg.media, fit: doc.bg.fit },
    font: { ...next.font, custom: doc.font.custom }, cursor: { ...next.cursor, image: doc.cursor.image },
  };
}

/** A brand new page, in the first preset. */
export const newDoc = (name = ""): Doc => applyPreset(emptyDoc(name), PRESETS[0]);

/** The preset a page is wearing, unless it has been changed since. */
export const presetOf = (doc: Doc): Preset | undefined => {
  const now = JSON.stringify(parseDoc(doc));
  return PRESETS.find((p) => JSON.stringify(applyPreset(doc, p)) === now);
};
