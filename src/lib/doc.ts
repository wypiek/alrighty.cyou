import { z } from "zod";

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
] as const;
export const NAME_EFFECTS = [
  "none", "gradient", "shine", "rainbow", "sparkle", "rainbow-sparkle", "chrome", "typewriter",
  "shuffle", "decrypt", "flicker", "fuzzy", "squiggle", "wave", "glitch",
] as const;
export const CURSOR_EFFECTS = ["none", "dots", "comet", "sparkle", "bubbles", "snow", "ring", "ghost"] as const;
export const CLICK_EFFECTS = ["none", "ripple", "burst", "hearts", "confetti", "sparks"] as const;
export const ENTRANCES = ["none", "fade", "pop", "rise", "blur", "swing", "unfold"] as const;
export const BORDER_FX = ["none", "beam", "twin", "rainbow", "pulse"] as const;
export const JOINED = ["none", "short", "long", "relative"] as const;
export const TITLE_FX = ["none", "type", "scroll", "blink"] as const;
export const ENTER_ICONS = ["none", "hand", "power", "play", "lock", "down", "heart"] as const;
export const FONTS = [
  ["commissioner", "Commissioner"], ["bricolage-grotesque", "Bricolage"], ["lexend", "Lexend"], ["syne", "Syne"],
  ["unbounded", "Unbounded"], ["orbitron", "Orbitron"], ["fredoka", "Fredoka"], ["baloo-2", "Baloo"],
  ["comic-neue", "Comic Neue"], ["caveat", "Caveat"], ["permanent-marker", "Marker"], ["fraunces", "Fraunces"],
  ["playfair-display", "Playfair"], ["instrument-serif", "Instrument Serif"], ["special-elite", "Typewriter"],
  ["jetbrains-mono", "JetBrains Mono"], ["vt323", "VT323"], ["silkscreen", "Silkscreen"],
  ["press-start-2p", "Press Start"], ["pirata-one", "Pirata"], ["rubik-glitch", "Rubik Glitch"], ["custom", "Your own"],
] as const;
export const WIDGETS = [
  "discord", "server", "spotify", "applemusic", "soundcloud", "youtube", "twitch", "github", "steam", "roblox",
  "telegram", "lastfm", "weather", "clock", "countdown", "image", "note",
] as const;

const font = z.enum(FONTS.map((f) => f[0]) as [string, ...string[]]).catch("commissioner");

export const Link = section({
  id,
  platform: z.string().regex(/^[a-z0-9]{1,24}$/).catch("website"),
  value: text(500),
  label: text(60),
  hidden: flag(false),
  button: flag(false), // a full-width row instead of an icon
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
export const Custom = section({ id, name: text(24), icon: z.string().regex(/^[a-z-]{1,20}$/).catch("star"), image: asset, color: hex("#ffffff") });

export const Doc = section({
  name: text(40),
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
    kind: pick(LAYOUTS, "card"),
    align: pick(["left", "center", "right"], "center"),
    width: num(320, 960, 440),
    place: pick(["top", "middle", "bottom"], "middle"),
    avatarSize: num(48, 200, 104),
    avatarRadius: num(0, 50, 50),
    bannerRadius: num(0, 40, 16),
    bannerHeight: num(80, 320, 150),
    iconSize: num(16, 48, 26),
    gap: num(4, 32, 14),
    buttonRadius: num(0, 32, 14),
    first: pick(["links", "widgets"], "links"),
  }),
  bg: section({
    color: hex("#1a1f29"),
    color2: hex("#2c3a55"),
    gradient: flag(true),
    angle: num(0, 360, 160),
    media: asset,
    fit: pick(["cover", "contain", "tile"], "cover"),
    dim: num(0, 95, 0),
    blur: num(0, 60, 0),
    drift: flag(false), // the background follows the pointer a little
    effect: pick(BG_EFFECTS, "none"),
    effectColor: hex("#ffffff"),
    amount: num(5, 100, 45),
    speed: num(10, 200, 100),
  }),
  card: section({
    show: flag(true),
    color: hex("#10141c"),
    color2: hex("#24304a"),
    gradient: flag(false),
    angle: num(0, 360, 180),
    opacity: num(0, 100, 55),
    blur: num(0, 60, 16),
    glass: flag(false),
    radius: num(0, 60, 26),
    padding: num(12, 56, 30),
    border: num(0, 8, 1),
    borderColor: hex("#ffffff"),
    borderOpacity: num(0, 100, 14),
    borderFx: pick(BORDER_FX, "none"),
    borderFxColor: hex("#7ab8ff"),
    borderFxColor2: hex("#ff9ec4"),
    shadow: num(0, 100, 40),
    tilt: num(0, 30, 0),
  }),
  color: section({
    accent: hex("#7ab8ff"),
    text: hex("#f3f5f8"),
    muted: hex("#a9b2c1"),
    icon: hex("#ffffff"),
    mono: flag(true), // every icon in the icon colour, else brand colours
    swap: flag(false), // widgets filled with the accent
  }),
  font: section({
    family: font,
    nameFamily: font,
    custom: asset,
    size: num(12, 22, 15),
    nameSize: num(16, 96, 30),
    spacing: num(-10, 40, 0),
    weight: pick(["regular", "bold"], "bold"),
  }),
  nameFx: section({ kind: pick(NAME_EFFECTS, "none"), color: hex("#ffffff"), color2: hex("#7ab8ff"), at: flag(false) }),
  glow: section({ name: num(0, 100, 0), icons: num(0, 100, 0), badges: num(0, 100, 0), avatar: num(0, 100, 0), color: hex("#7ab8ff") }),
  cursor: section({ image: asset, effect: pick(CURSOR_EFFECTS, "none"), color: hex("#ffffff"), click: pick(CLICK_EFFECTS, "none"), clickColor: hex("#7ab8ff") }),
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
    color: hex("#ffffff"),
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
  meta: section({ title: text(70), description: text(180), image: asset, overlay: flag(true), favicon: asset, color: hex("#7ab8ff"), titleFx: pick(TITLE_FX, "none"), index: flag(true) }),
});

export type Doc = z.infer<typeof Doc>;
export type LinkT = z.infer<typeof Link>;
export type WidgetT = z.infer<typeof Widget>;
export type TrackT = z.infer<typeof Track>;
export type CustomT = z.infer<typeof Custom>;
export type ProjectT = z.infer<typeof Project>;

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
  if (/\.(ico|txt|xml|json|png|jpg|js|css|webmanifest)$/.test(h) || RESERVED.has(h)) return "That name is reserved.";
  return null;
}
