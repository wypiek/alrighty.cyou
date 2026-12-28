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
  {
    id: "bump", name: "Bump", look: {
      layout: { align: "center", place: "middle", width: 410, button: "frost", buttonRadius: 24, frame: "orbit", avatarSize: 124, avatarRadius: 50 },
      bg: { color: "#eceff2", effect: "map", effectColor: "#0a43ff", amount: 45 },
      card: { color: "#ffffff", opacity: 62, blur: 16, border: 1, borderColor: "#ffffff", radius: 38 },
      color: { accent: "#0a43ff", text: "#0b0b0f", muted: "#54565e", icon: "#0a43ff", cap: "#ffffff", capText: "#0a35e0", plate: "#0a35e0" },
      font: { family: "commissioner", nameFamily: "sofia-sans-extra-condensed", nameSize: 66 },
      nameFx: { kind: "diecut", color: "#0b0b0f", color2: "#ffffff" },
      glow: { color: "#38e552" },
      cursor: { click: "ripple", clickColor: "#0a43ff" },
    },
  },
  {
    id: "open-late", name: "Open late", look: {
      layout: { align: "center", place: "middle", width: 420, button: "neon", buttonRadius: 26, avatarRadius: 50 },
      bg: { color: "#4a2520", effect: "brick", amount: 100 },
      card: { color: "#190b0e", opacity: 82, border: 1, borderColor: "#ff2e88", radius: 26 },
      color: { accent: "#ffd84a", text: "#fff1f7", muted: "#f0cad9", icon: "#fff1f7", plate: "#ff2e88", hover: "#21c8ff" },
      font: { family: "tilt-neon", nameFamily: "tilt-neon", nameSize: 62, size: 19, weight: "regular" },
      nameFx: { kind: "flicker", color: "#ffe3f0", color2: "#ff2e88" },
      glow: { avatar: 60, color: "#ff2e88" },
    },
  },
  {
    id: "boarding", name: "Boarding pass", look: {
      layout: { kind: "card", place: "middle", width: 460, button: "stub", avatarRadius: 12, avatarSize: 88 },
      bg: { color: "#8dbcf2", color2: "#fbc7a4", gradient: true, angle: 180, effect: "dust", effectColor: "#ffffff", amount: 25 },
      card: { finish: "ticket", color: "#fbf8ef", border: 0, padding: 26 },
      color: { accent: "#d3222a", text: "#182243", muted: "#59617c", icon: "#182243", cap: "#f1e2bd", capText: "#182243", plate: "#182243" },
      font: { family: "commissioner", nameFamily: "jetbrains-mono", nameSize: 38 },
    },
  },
  {
    id: "first-edition", name: "First edition", look: {
      layout: { kind: "card", align: "center", place: "middle", width: 400, button: "flat", buttonRadius: 8, avatarSize: 200, avatarRadius: 4 },
      bg: { color: "#0d0b1c", color2: "#2b1c52", gradient: true, effect: "stars", effectColor: "#cbbcff", amount: 40 },
      card: { finish: "foil", color: "#1b1638", color2: "#4a2a78", gradient: true, border: 0, radius: 24, padding: 22, tilt: 16 },
      color: { accent: "#ffd36b", text: "#ffffff", muted: "#d3c8f2", icon: "#ffffff" },
      font: { family: "commissioner", nameFamily: "syne", nameSize: 40 },
      cursor: { effect: "sparkle", color: "#ffe9a8" },
    },
  },
  {
    id: "label-maker", name: "Label maker", look: {
      layout: { place: "middle", width: 440, button: "tape", frame: "photo", avatarSize: 128, avatarRadius: 0 },
      bg: { color: "#8fa39a", effect: "steel", amount: 55 },
      card: { finish: "steel", color: "#a9bbb2", border: 0, radius: 8, padding: 38 },
      color: { accent: "#0b4fa3", text: "#0c1512", muted: "#22302b", icon: "#0c1512", cap: "#b01019", capText: "#ffffff", plate: "#5c0a0f" },
      font: { nameSize: 38 },
      nameFx: { kind: "tape", color: "#ffffff", color2: "#141414" },
    },
  },
  {
    id: "issue-one", name: "Issue one", look: {
      layout: { kind: "card", align: "center", place: "middle", width: 460, button: "ink", avatarRadius: 50, avatarSize: 120 },
      bg: { color: "#4cc3ff", effect: "halftone", effectColor: "#ff3f74", amount: 60 },
      card: { finish: "ink", color: "#fffbe9", borderColor: "#111111", border: 5, radius: 4 },
      color: { accent: "#ff3f3f", text: "#111111", muted: "#4a463b", icon: "#111111", cap: "#ffe04a", capText: "#111111", plate: "#111111", hover: "#ffe04a", hoverText: "#111111" },
      font: { family: "comic-neue", nameFamily: "bangers", nameSize: 62, size: 19, weight: "regular" },
      nameFx: { kind: "outline", color: "#ffe04a", color2: "#111111" },
      cursor: { click: "burst", clickColor: "#ff3f3f" },
    },
  },
  {
    id: "dial-up", name: "Dial-up", look: {
      layout: { kind: "card", place: "middle", width: 440, button: "bevel", buttonRadius: 0, avatarRadius: 0, avatarSize: 80, gap: 12 },
      bg: { color: "#0a8a8a" },
      card: { finish: "window", color: "#c0c0c0", border: 0, radius: 0, padding: 18 },
      color: { accent: "#000080", text: "#000000", muted: "#222222", icon: "#000000", cap: "#c0c0c0", capText: "#000000", plate: "#000000", hover: "#c0c0c0", hoverText: "#000000" },
      font: { family: "vt323", nameFamily: "vt323", size: 21, nameSize: 46, weight: "regular" },
    },
  },
  {
    id: "signal-chain", name: "Signal chain", look: {
      layout: { kind: "card", align: "center", place: "middle", width: 470, button: "rack", buttonRadius: 5, frame: "bezel", avatarRadius: 50, avatarSize: 112 },
      bg: { color: "#6b3c1f", effect: "wood", amount: 100 },
      card: { finish: "steel", color: "#34383d", border: 0, radius: 8, padding: 42 },
      color: { accent: "#ff6a1f", text: "#f4f4ee", muted: "#c5c9cd", icon: "#f4f4ee", cap: "#24272b", capText: "#f4f4ee", plate: "#ff6a1f" },
      font: { family: "commissioner", nameFamily: "doto", nameSize: 46, size: 16 },
      nameFx: { kind: "display", color: "#7dffb2", color2: "#04120a" },
    },
  },
  {
    id: "jean-jacket", name: "Jean jacket", look: {
      layout: { align: "center", place: "middle", width: 430, button: "patch", buttonRadius: 16, frame: "stitched", avatarRadius: 50, avatarSize: 116 },
      bg: { color: "#2c4770", effect: "denim", effectColor: "#a9c2e6", amount: 75 },
      card: { finish: "cloth", color: "#3d5e92", border: 0, borderColor: "#ffe7b0", radius: 26, padding: 34 },
      color: { accent: "#f2b632", text: "#ffffff", muted: "#dbe6f7", icon: "#ffffff", cap: "#b8321c", capText: "#fff3dc", plate: "#ffe7b0", hover: "#1f7a5c", hoverText: "#fff3dc" },
      font: { family: "fredoka", nameFamily: "fredoka", nameSize: 52, size: 18 },
      nameFx: { kind: "outline", color: "#fff3dc", color2: "#b8321c" },
    },
  },
  {
    id: "itemised", name: "Itemised", look: {
      layout: { kind: "card", align: "center", place: "middle", width: 390, button: "print", avatarRadius: 0, avatarSize: 84, gap: 12 },
      bg: { color: "#cf9660", effect: "wood", amount: 65 },
      card: { finish: "receipt", color: "#fdfcf6", border: 0, radius: 0, padding: 30 },
      color: { accent: "#1b1b1b", text: "#1b1b1b", muted: "#4a4842", icon: "#1b1b1b" },
      font: { family: "vt323", nameFamily: "vt323", size: 21, nameSize: 58, weight: "regular" },
    },
  },
  {
    id: "blackboard", name: "Blackboard", look: {
      layout: { kind: "card", align: "center", place: "middle", width: 520, button: "chalk", avatarRadius: 50 },
      bg: { color: "#5a4433", effect: "slate", effectColor: "#ffffff", amount: 30 },
      card: { finish: "board", color: "#23463a", border: 0, borderColor: "#a56a35", radius: 6, padding: 32 },
      color: { accent: "#ffdc73", text: "#f7f5ea", muted: "#c9dbd0", icon: "#f7f5ea", plate: "#f7f5ea" },
      font: { family: "caveat", nameFamily: "cabin-sketch", size: 22, nameSize: 64, weight: "regular" },
      nameFx: { color: "#f7f5ea" },
    },
  },
  {
    id: "rev-a", name: "Rev A", look: {
      layout: { kind: "card", place: "middle", width: 520, button: "draft", buttonRadius: 0, avatarRadius: 0, avatarSize: 92 },
      bg: { color: "#0f4a8f", effect: "grid", effectColor: "#ffffff", amount: 60 },
      card: { finish: "sheet", color: "#0f4a8f", border: 0, borderColor: "#d6e8ff", radius: 0 },
      color: { accent: "#ffe07a", text: "#ffffff", muted: "#cfe2fb", icon: "#ffffff", plate: "#d6e8ff" },
      font: { family: "jetbrains-mono", nameFamily: "jetbrains-mono", size: 16, nameSize: 40, weight: "regular" },
    },
  },
  {
    id: "laptop-lid", name: "Laptop lid", look: {
      layout: { align: "center", place: "middle", width: 520, button: "sticker", buttonRadius: 16, frame: "sticker", avatarRadius: 50, avatarSize: 136 },
      bg: { color: "#c3c8ce", effect: "steel", amount: 45 },
      card: { finish: "steel", color: "#dfe3e7", border: 0, radius: 22, padding: 40 },
      color: { accent: "#ff4b33", text: "#14181c", muted: "#363d45", icon: "#14181c", cap: "#ffffff", capText: "#14181c", plate: "#8b939c" },
      font: { family: "commissioner", nameFamily: "unbounded", nameSize: 46 },
      nameFx: { kind: "diecut", color: "#14181c", color2: "#ffffff" },
    },
  },
  {
    id: "toy-shop", name: "Toy shop", look: {
      layout: { kind: "card", align: "center", place: "middle", width: 430, button: "gloss", buttonRadius: 23, frame: "pin", avatarSize: 118, avatarRadius: 50 },
      bg: { color: "#ffcf2e", effect: "bubbles", effectColor: "#ffffff", amount: 30 },
      card: { finish: "plastic", color: "#ffffff", border: 0, borderColor: "#c23a12", radius: 46, padding: 26 },
      color: { accent: "#c4126f", text: "#3b1030", muted: "#7a4668", icon: "#3b1030", cap: "#fff4fa", capText: "#3b1030", plate: "#b0508a" },
      font: { family: "fredoka", nameFamily: "fredoka", nameSize: 54 },
      nameFx: { kind: "extrude", color: "#ff4fae", color2: "#8f0f5c" },
      cursor: { click: "confetti", clickColor: "#e0218a" },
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
      card: { color: "#0c1a11", border: 1, borderColor: "#39d977", radius: 0 },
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
      color: { accent: "#1c5f94", text: "#102a3e", muted: "#34506a", icon: "#1c5f94", cap: "#e1eef7", capText: "#102a3e", plate: "#5b8bb0", hover: "#1c5f94", hoverText: "#ffffff" },
      font: { family: "lexend", nameFamily: "lexend" },
    },
  },
  {
    id: "arcade", name: "Arcade", look: {
      layout: { align: "center", place: "middle", buttonRadius: 0, avatarRadius: 0 },
      bg: { color: "#1c1048", effect: "stars", effectColor: "#ffe66b", amount: 60 },
      card: { color: "#2b1b6b", border: 3, borderColor: "#5ee7ff", radius: 0 },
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
