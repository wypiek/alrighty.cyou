// The shape of a bio page, and the only place that decides what may be stored in one.
// Runs in the browser (live feedback while editing) and on the server (the real check).

export type LinkBlock = {
  id: string;
  type: "link";
  title: string;
  url: string;
  note: string;
  bright: boolean;
  hidden: boolean;
  /** Epoch milliseconds, or null for "always". */
  from: number | null;
  until: number | null;
};
export type HeadingBlock = { id: string; type: "heading"; text: string; hidden: boolean };
export type TextBlock = { id: string; type: "text"; text: string; hidden: boolean };
export type Block = LinkBlock | HeadingBlock | TextBlock;

export const SHAPES = ["square", "soft", "pill"] as const;
export type Shape = (typeof SHAPES)[number];
export type Contact = { email: string; phone: string; org: string };
export type Doc = {
  name: string;
  bio: string;
  theme: string;
  shape: Shape;
  contact: Contact;
  published: boolean;
  blocks: Block[];
};

export const LIMITS = { name: 60, bio: 240, title: 80, note: 120, text: 600, url: 2000, blocks: 60 };

export class Invalid extends Error {
  field: string;
  constructor(field: string, message: string) {
    super(message);
    this.name = "Invalid";
    this.field = field;
  }
}
/** By name, not instanceof: each route's bundle has its own copy of the class, and they share one Store. */
export const isInvalid = (e: unknown): e is Invalid => e instanceof Error && e.name === "Invalid";

const RESERVED = new Set(
  ("a about abuse account admin alrighty api app assets avatar blog contact dashboard edit editor explore favicon " +
    "help home icon legal login logout me new null og opengraph-image pages pricing privacy recover register robots root security settings " +
    "signin signup sitemap static stats status support terms undefined vcard www").split(" "),
);

export function parseHandle(raw: unknown): string {
  const handle = String(raw ?? "").trim().replace(/^@/, "").toLowerCase();
  if (handle.length < 3) throw new Invalid("handle", "Use at least 3 characters.");
  if (handle.length > 30) throw new Invalid("handle", "Use 30 characters or fewer.");
  if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(handle))
    throw new Invalid("handle", "Use letters, numbers, and single - or _ between them.");
  if (RESERVED.has(handle)) throw new Invalid("handle", "That name is reserved.");
  return handle;
}

/** Accepts what people actually type: "example.com", "me@example.com", "+48 600 100 200". */
export function parseUrl(raw: unknown): string {
  const text = String(raw ?? "").trim();
  if (!text) throw new Invalid("url", "Add a link.");
  if (text.length > LIMITS.url) throw new Invalid("url", "That link is too long.");
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(text)) return `mailto:${text}`;
  if (/^\+?[\d\s().-]{7,20}$/.test(text) && !/^\d+(\.\d+){3}$/.test(text)) return `tel:${text.replace(/[^\d+]/g, "")}`;

  // "host:8080" is an address, not a scheme.
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/:]+\.[^/:]+:\d/.test(text);
  let url: URL;
  try {
    url = new URL(hasScheme ? text : `https://${text}`);
  } catch {
    throw new Invalid("url", "That doesn't look like a link.");
  }
  if (!["https:", "http:", "mailto:", "tel:"].includes(url.protocol))
    throw new Invalid("url", "Links can be web addresses, emails or phone numbers.");
  if (url.protocol.startsWith("http")) {
    if (!url.hostname.includes(".")) throw new Invalid("url", "That doesn't look like a link.");
    if (url.username || url.password) throw new Invalid("url", "Remove the username or password from that link.");
  }
  return url.href;
}

function text(raw: unknown, field: string, max: number, multiline = false): string {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "string") throw new Invalid(field, "Expected text.");
  // Drop control characters and the bidi overrides used to disguise text.
  let clean = raw.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "");
  if (!multiline) clean = clean.replace(/\n/g, " ");
  clean = clean.trim();
  if ([...clean].length > max) throw new Invalid(field, `Keep this under ${max} characters.`);
  return clean;
}

function time(raw: unknown, field: string): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw !== "number" || !Number.isSafeInteger(raw) || raw < 0 || raw > 8.64e15)
    throw new Invalid(field, "That isn't a valid date.");
  return raw;
}

function parseBlock(raw: any, seen: Set<string>): Block {
  if (!raw || typeof raw !== "object") throw new Invalid("blocks", "Unknown block.");
  const id = String(raw.id ?? "");
  if (!/^[A-Za-z0-9_-]{4,24}$/.test(id) || seen.has(id)) throw new Invalid("blocks", "Block has a bad id.");
  seen.add(id);
  const at = (field: string) => `${id}.${field}`;
  const hidden = raw.hidden === true;
  if (raw.type === "heading") return { id, type: "heading", text: text(raw.text, at("text"), LIMITS.title), hidden };
  if (raw.type === "text") return { id, type: "text", text: text(raw.text, at("text"), LIMITS.text, true), hidden };
  if (raw.type !== "link") throw new Invalid("blocks", "Unknown block.");

  let url: string;
  try {
    url = parseUrl(raw.url);
  } catch (e) {
    throw new Invalid(at("url"), (e as Error).message);
  }
  const from = time(raw.from, at("from"));
  const until = time(raw.until, at("until"));
  if (from !== null && until !== null && until <= from) throw new Invalid(at("until"), "The end has to be after the start.");
  return {
    id, type: "link", url, hidden, from, until,
    title: text(raw.title, at("title"), LIMITS.title) || prettyUrl(url),
    note: text(raw.note, at("note"), LIMITS.note),
    bright: raw.bright === true,
  };
}

export function parseDoc(raw: any): Doc {
  if (!raw || typeof raw !== "object") throw new Invalid("page", "Expected a page.");
  if (!Array.isArray(raw.blocks)) throw new Invalid("blocks", "Expected a list of blocks.");
  if (raw.blocks.length > LIMITS.blocks) throw new Invalid("blocks", `A page can hold ${LIMITS.blocks} blocks.`);
  const seen = new Set<string>();
  const email = text(raw.contact?.email, "contact.email", 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Invalid("contact.email", "Check that email address.");
  const phone = text(raw.contact?.phone, "contact.phone", 30);
  if (phone && !/^\+?[\d\s().-]{5,}$/.test(phone)) throw new Invalid("contact.phone", "Check that phone number.");
  const theme = String(raw.theme ?? "");
  return {
    name: text(raw.name, "name", LIMITS.name),
    bio: text(raw.bio, "bio", LIMITS.bio, true),
    theme: /^[a-z0-9-]{1,24}$/.test(theme) ? theme : "till",
    shape: SHAPES.includes(raw.shape) ? raw.shape : "soft",
    contact: { email, phone, org: text(raw.contact?.org, "contact.org", 80) },
    published: raw.published !== false,
    blocks: raw.blocks.map((b: unknown) => parseBlock(b, seen)),
  };
}

export function emptyDoc(handle: string): Doc {
  return { name: handle, bio: "", theme: "till", shape: "soft", contact: { email: "", phone: "", org: "" }, published: true, blocks: [] };
}

export function isLive(block: Block, now: number): boolean {
  if (block.hidden) return false;
  if (block.type !== "link") return block.text !== "";
  return (block.from === null || now >= block.from) && (block.until === null || now < block.until);
}

/** What a visitor sees right now. Scheduled and hidden blocks never leave the server. */
export function visibleBlocks(doc: Doc, now: number): Block[] {
  return doc.blocks.filter((b) => isLive(b, now));
}

export function prettyUrl(url: string): string {
  return url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, "").replace(/\/$/, "");
}

export function vcard(doc: Doc, pageUrl: string): string {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${esc(doc.name)}`, `N:${esc(doc.name)};;;;`];
  if (doc.contact.org) lines.push(`ORG:${esc(doc.contact.org)}`);
  if (doc.contact.email) lines.push(`EMAIL;TYPE=INTERNET:${esc(doc.contact.email)}`);
  if (doc.contact.phone) lines.push(`TEL:${esc(doc.contact.phone)}`);
  if (doc.bio) lines.push(`NOTE:${esc(doc.bio)}`);
  lines.push(`URL:${pageUrl}`, "END:VCARD", "");
  return lines.join("\r\n");
}
