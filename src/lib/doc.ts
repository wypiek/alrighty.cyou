import { z } from "zod";
import { BADGE_ART, claims, claimsHandle, SITE_BADGES, untick, unturn } from "./claims.ts";

// A profile is one JSON document. Every field falls back to its default, so any
// input, however old or broken, parses into something the page can draw.

const hex = (d: string) => z.string().regex(/^#[0-9a-f]{6}$/i).catch(d);
const num = (min: number, max: number, d: number) => z.number().min(min).max(max).catch(d);
const flag = (d: boolean) => z.boolean().catch(d);
const text = (max: number, d = "") => z.string().transform((s) => s.slice(0, max)).catch(d);
const pick = <const T extends readonly [string, ...string[]]>(options: T, d: T[number]) =>
  z.enum(options).catch(d as never);
const asset = z.string().regex(/^(\/u\/[\w-]+\.\w{2,5})?$/).catch("");
const section = <T extends z.ZodRawShape>(shape: T) =>
  z.preprocess((v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), z.object(shape));
const list = <T extends z.ZodType>(item: T, max: number) =>
  z.preprocess((v) => (Array.isArray(v) ? v.slice(0, max) : []), z.array(item));
const id = z.string().regex(/^[\w-]{1,24}$/).catch(() => newId());

export const newId = () => Math.random().toString(36).slice(2, 10);

export const LAYOUTS = ["card", "tabs", "bare", "banner", "folio"] as const;
export const BG_EFFECTS = [
  "none", "rain", "snow", "stars", "fireflies", "petals", "bubbles", "dust",
  "aurora", "plasma", "dither", "rays", "scanlines", "grain",
  "map", "grid", "halftone", "denim", "brick", "steel", "wood", "slate",
] as const;
export const NAME_EFFECTS = [
  "none", "gradient", "shine", "rainbow", "sparkle", "rainbow-sparkle", "chrome", "typewriter",
  "shuffle", "decrypt", "flicker", "fuzzy", "squiggle", "wave", "glitch",
  "extrude", "outline", "diecut", "tape", "display",
] as const;
/** What buttons are made of. The first two are the plain ones. */
export const BUTTONS = ["key", "flat", "frost", "gloss", "sticker", "tape", "stub", "bevel", "patch", "ink", "rack", "neon", "chalk", "draft", "print"] as const;
/** Buttons with a face of their own use the button colours. The rest are drawn straight onto what is behind them. */
export const hasFace = (b: string) => !["flat", "neon", "chalk", "draft", "print"].includes(b);
export const FINISHES = ["none", "plastic", "foil", "ticket", "receipt", "window", "cloth", "ink", "steel", "board", "sheet"] as const;
export const FRAMES = ["none", "sticker", "orbit", "pin", "photo", "stitched", "bezel"] as const;
export const CURSOR_EFFECTS = ["none", "dots", "comet", "sparkle", "bubbles", "snow", "ring", "ghost"] as const;
export const CLICK_EFFECTS = ["none", "ripple", "burst", "hearts", "confetti", "sparks"] as const;
export const ENTRANCES = ["none", "fade", "pop", "rise", "blur", "swing", "unfold"] as const;
export const BORDER_FX = ["none", "beam", "twin", "rainbow", "pulse"] as const;
export const JOINED = ["none", "short", "long", "relative"] as const;
export const TITLE_FX = ["none", "type", "scroll", "blink"] as const;
export const ENTER_ICONS = ["none", "hand", "power", "play", "lock", "down", "heart"] as const;
export const FONTS = [
  ["rubik", "Rubik"], ["commissioner", "Commissioner"], ["bricolage-grotesque", "Bricolage"], ["lexend", "Lexend"], ["syne", "Syne"],
  ["unbounded", "Unbounded"], ["orbitron", "Orbitron"], ["fredoka", "Fredoka"], ["baloo-2", "Baloo"],
  ["comic-neue", "Comic Neue"], ["caveat", "Caveat"], ["permanent-marker", "Marker"], ["fraunces", "Fraunces"],
  ["playfair-display", "Playfair"], ["instrument-serif", "Instrument Serif"], ["special-elite", "Typewriter"],
  ["jetbrains-mono", "JetBrains Mono"], ["vt323", "VT323"], ["silkscreen", "Silkscreen"],
  ["sofia-sans-extra-condensed", "Sofia Condensed"], ["bangers", "Bangers"], ["cabin-sketch", "Cabin Sketch"], ["tilt-neon", "Tilt Neon"], ["doto", "Doto"],
  ["press-start-2p", "Press Start"], ["pirata-one", "Pirata"], ["rubik-glitch", "Rubik Glitch"], ["custom", "Your own"],
] as const;
export const WIDGETS = [
  "discord", "server", "spotify", "applemusic", "soundcloud", "youtube", "twitch", "github", "steam", "roblox",
  "telegram", "lastfm", "weather", "clock", "countdown", "image", "note",
] as const;

const font = z.enum(FONTS.map((f) => f[0]) as [string, ...string[]]).catch("rubik");

export const Link = section({
  id,
  platform: z.string().regex(/^[a-z0-9]{1,24}$/).catch("website"),
  value: text(500),
  label: text(60),
  note: text(80), // a small line under the label, on buttons
  bright: flag(false), // the one key that stands out
  hidden: flag(false),
  button: flag(true), // a full-width row instead of an icon
  copy: flag(false), // press copies the value instead of opening it
  icon: asset,
  color: hex("").or(z.literal("")).catch(""),
  glow: flag(true),
});

export const Widget = section({
  id,
  type: pick(WIDGETS, "note"),
  value: text(300),
  title: text(80),
  body: text(600),
  extra: text(120),
  wide: flag(false),
});

export const Track = section({ id, src: asset, title: text(80), artist: text(80), cover: asset });
export const Project = section({ id, title: text(60), text: text(200), url: text(300), image: asset });
/** A badge someone made. One that claims to come from the site loses its name, however it got into the page. */
export const Custom = section({ id: id.refine((v) => !(SITE_BADGES as readonly string[]).includes(v)).catch(() => newId()), name: text(24).transform((s) => (claims(s) ? "" : unturn(s))), icon: pick(BADGE_ART, "star"), image: asset, color: hex("#ffffff") });

export const Doc = section({
  name: text(40).transform((s) => (untick(s) === s.trim() ? s : untick(s))),
  pronouns: text(24),
  occupation: text(40),
  location: text(40),
  avatar: asset,
  banner: asset,
  bio: section({
    lines: list(text(240), 12),
    typed: flag(false),
    type: num(10, 300, 60),
    erase: num(5, 200, 30),
    hold: num(300, 8000, 1800),
  }),
  links: list(Link, 80),
  layout: section({
    kind: pick(LAYOUTS, "bare"),
    align: pick(["left", "center", "right"], "left"),
    width: num(320, 960, 480),
    place: pick(["top", "middle", "bottom"], "top"),
    avatarSize: num(48, 200, 104),
    avatarRadius: num(0, 50, 14),
    bannerRadius: num(0, 40, 16),
    bannerHeight: num(80, 320, 150),
    iconSize: num(16, 48, 26),
    gap: num(4, 32, 14),
    buttonRadius: num(0, 32, 16),
    button: pick(BUTTONS, "key"),
    frame: pick(FRAMES, "none"), // around the profile picture
    first: pick(["links", "widgets"], "links"),
  }),
  bg: section({
    color: hex("#c4e3d0"),
    color2: hex("#ffd23f"),
    gradient: flag(false),
    angle: num(0, 360, 160),
    media: asset,
    fit: pick(["cover", "contain", "tile"], "cover"),
    dim: num(0, 95, 0),
    blur: num(0, 60, 0),
    drift: flag(false), // the background follows the pointer a little
    effect: pick(BG_EFFECTS, "none"),
    effectColor: hex("#1e6b4a"),
    amount: num(5, 100, 45),
    speed: num(10, 200, 100),
  }),
  card: section({
    show: flag(true),
    color: hex("#e4f0e8"),
    color2: hex("#ffd23f"),
    gradient: flag(false),
    angle: num(0, 360, 180),
    opacity: num(0, 100, 100),
    blur: num(0, 60, 0),
    glass: flag(false),
    finish: pick(FINISHES, "none"),
    radius: num(0, 60, 26),
    padding: num(12, 56, 30),
    border: num(0, 8, 2),
    borderColor: hex("#1e6b4a"),
    borderOpacity: num(0, 100, 100),
    borderFx: pick(BORDER_FX, "none"),
    borderFxColor: hex("#ff6a45"),
    borderFxColor2: hex("#ffd23f"),
    shadow: num(0, 100, 0),
    tilt: num(0, 30, 0),
  }),
  color: section({
    accent: hex("#ff6a45"),
    text: hex("#14241b"),
    muted: hex("#3f5a4a"),
    icon: hex("#14241b"),
    cap: hex("#fbfffc"), // a key, its lettering, the plate under it, and the key under a pointer
    capText: hex("#14241b"),
    plate: hex("#1e6b4a"),
    hover: hex("#ffd23f"),
    hoverText: hex("#14241b"),
    mono: flag(true), // every icon in the icon colour, else brand colours
    swap: flag(false), // widgets filled with the accent
  }),
  font: section({
    family: font,
    nameFamily: font,
    custom: asset,
    size: num(12, 22, 17),
    nameSize: num(16, 96, 34),
    spacing: num(-10, 40, 0),
    weight: pick(["regular", "bold"], "bold"),
  }),
  nameFx: section({ kind: pick(NAME_EFFECTS, "none"), color: hex("#14241b"), color2: hex("#ff6a45"), at: flag(false) }),
  glow: section({ name: num(0, 100, 0), icons: num(0, 100, 0), badges: num(0, 100, 0), avatar: num(0, 100, 0), color: hex("#ff6a45") }),
  cursor: section({ image: asset, effect: pick(CURSOR_EFFECTS, "none"), color: hex("#ff6a45"), click: pick(CLICK_EFFECTS, "none"), clickColor: hex("#1e6b4a") }),
  enter: section({
    on: flag(false),
    text: text(80, "click to enter"),
    sub: text(120),
    icon: pick(ENTER_ICONS, "none"),
    blur: num(0, 60, 24),
    sound: flag(false),
    entrance: pick(ENTRANCES, "rise"),
  }),
  audio: section({
    tracks: list(Track, 10),
    player: flag(true),
    volumeButton: flag(true),
    shuffle: flag(false),
    volume: num(0, 100, 40),
    start: num(0, 600, 0),
  }),
  widgets: list(Widget, 12),
  folio: section({ about: text(1500), skills: list(text(32), 30), projects: list(Project, 12) }),
  badges: section({
    show: flag(true),
    order: list(text(32), 40),
    hidden: list(text(32), 40),
    colors: z.record(z.string().max(32), hex("#ffffff")).catch({}),
    mono: flag(false),
    color: hex("#14241b"),
    custom: list(Custom, 10),
  }),
  discord: section({
    id: z.string().regex(/^(\d{15,21})?$/).catch(""),
    avatar: flag(false),
    decoration: flag(false),
    activity: flag(true),
    tag: flag(true),
    idle: text(60),
  }),
  show: section({ views: flag(true), joined: pick(JOINED, "none"), uid: flag(false), share: flag(true), board: flag(true) }),
  meta: section({ title: text(70), description: text(180), image: asset, overlay: flag(true), favicon: asset, color: hex("#ff6a45"), titleFx: pick(TITLE_FX, "none"), index: flag(true) }),
});

export type Doc = z.infer<typeof Doc>;
export type LinkT = z.infer<typeof Link>;
export type WidgetT = z.infer<typeof Widget>;
export type TrackT = z.infer<typeof Track>;
export type CustomT = z.infer<typeof Custom>;
export type ProjectT = z.infer<typeof Project>;

/** What's wrong with a page someone is saving, if it passes itself off as something only the site can give. */
export function forgery(input: unknown): string | null {
  const d = input as { name?: unknown; badges?: { custom?: unknown } } | null;
  const made = Array.isArray(d?.badges?.custom) ? (d.badges.custom as ({ name?: unknown } | null)[]) : [];
  const bad = made.map((b) => String(b?.name ?? "")).find(claims);
  if (bad !== undefined) return `You can't make a badge called “${bad.slice(0, 24)}”. Verified, Staff and Developer are only given out by the site.`;
  if (typeof d?.name === "string" && untick(d.name) !== d.name.trim()) return "Names can't have a tick in them. Only the site can mark someone as verified.";
  return null;
}
export const parseDoc = (input: unknown): Doc => Doc.parse(input);
export const emptyDoc = (name = ""): Doc => parseDoc({ name });

// What a shared template carries, and the pieces it can be applied in.
export const PIECES = {
  layout: ["layout", "card"],
  background: ["bg"],
  colours: ["color", "nameFx", "glow"],
  font: ["font"],
  motion: ["cursor", "enter"],
  audio: ["audio"],
} as const satisfies Record<string, readonly (keyof Doc)[]>;
export type Piece = keyof typeof PIECES;

export function applyPieces(doc: Doc, look: Doc, pieces: Piece[]): Doc {
  const next: Record<string, unknown> = { ...doc };
  for (const piece of pieces) for (const key of PIECES[piece]) next[key] = structuredClone(look[key]);
  return parseDoc(next);
}
export function lookOf(doc: Doc): Doc {
  return applyPieces(emptyDoc(), doc, Object.keys(PIECES) as Piece[]);
}

/** Every uploaded file a profile points at. */
export const assetsIn = (doc: unknown): string[] =>
  [...new Set([...JSON.stringify(doc).matchAll(/"\/u\/([\w-]+)\.\w{2,5}"/g)].map((m) => m[1]))];

export const RESERVED = new Set(
  ("api u i p t frame dash login signup recover templates leaderboard privacy terms about admin settings account help support " +
    "fonts icons art audio favicon robots sitemap manifest static public assets alrighty official staff mod root null undefined me new edit search explore www mail").split(" "),
);
export const HANDLE = /^[a-z0-9](?:[a-z0-9_.-]{0,22}[a-z0-9])?$/;
export function handleProblem(raw: string): string | null {
  const h = raw.toLowerCase();
  if (!h) return "Pick a name first.";
  if (h.length > 24) return "24 characters at most.";
  if (!HANDLE.test(h)) return "Use letters, numbers, dots, dashes and underscores. Start and end with a letter or number.";
  if (claimsHandle(h)) return "That name is reserved.";
  if (/\.(ico|txt|xml|json|png|jpg|js|css|webmanifest)$/.test(h) || RESERVED.has(h)) return "That name is reserved.";
  return null;
}
