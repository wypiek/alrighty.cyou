import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { emptyDoc, Invalid, isLive, parseDoc, parseHandle, type Doc } from "./doc.ts";

const DAY = 86_400_000;
const SESSION_DAYS = 60;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, handle TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL, recovery TEXT NOT NULL, created INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS pages (
    user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    doc TEXT NOT NULL, version INTEGER NOT NULL, updated INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS avatars (
    user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL, bytes BLOB NOT NULL, tag TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS hits (
    user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL,
    PRIMARY KEY (user, day, kind, key)) WITHOUT ROWID;
`;

export type User = { id: number; handle: string };
export type Stats = {
  days: { day: string; views: number; clicks: number }[];
  links: Record<string, number>;
  referrers: { host: string; n: number }[];
};

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const kdf = (secret: string, salt: Buffer) =>
  new Promise<Buffer>((ok, bad) =>
    scrypt(secret, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? bad(e) : ok(k))),
  );

async function hash(secret: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await kdf(secret, salt)).toString("hex")}`;
}
async function matches(secret: string, stored: string) {
  const [salt, key] = stored.split(":");
  return timingSafeEqual(await kdf(secret, Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
}
// Compared against when a handle doesn't exist, so a miss takes as long as a wrong password.
const NOBODY = `${"0".repeat(32)}:${"0".repeat(64)}`;

function checkPassword(raw: unknown): string {
  const password = String(raw ?? "");
  if (password.length < 8) throw new Invalid("password", "Use at least 8 characters.");
  if (password.length > 200) throw new Invalid("password", "That password is too long.");
  return password;
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
function recoveryCode() {
  const chars = [...randomBytes(20)].map((b) => ALPHABET[b % ALPHABET.length]).join("");
  return chars.match(/.{5}/g)!.join("-");
}
const normalCode = (raw: unknown) => String(raw ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 64);

export class Store {
  #db: DatabaseSync;
  #now: () => number;

  constructor(path: string, now: () => number = Date.now) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.#db = new DatabaseSync(path);
    this.#now = now;
    this.#db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    this.#db.exec(SCHEMA);
  }

  #tx<T>(work: () => T): T {
    this.#db.exec("BEGIN IMMEDIATE");
    try {
      const out = work();
      this.#db.exec("COMMIT");
      return out;
    } catch (e) {
      this.#db.exec("ROLLBACK");
      throw e;
    }
  }

  isTaken(handle: string) {
    return this.#db.prepare("SELECT 1 FROM users WHERE handle = ?").get(handle) !== undefined;
  }

  /** The recovery code is returned once and only its hash is kept. */
  async signup(rawHandle: unknown, rawPassword: unknown): Promise<{ user: User; recovery: string }> {
    const handle = parseHandle(rawHandle);
    const password = checkPassword(rawPassword);
    if (this.isTaken(handle)) throw new Invalid("handle", "Someone already has that name.");
    const recovery = recoveryCode();
    const [p, r] = await Promise.all([hash(password), hash(normalCode(recovery))]);
    const now = this.#now();
    const id = this.#tx(() => {
      const row = this.#db
        .prepare("INSERT INTO users (handle, password, recovery, created) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id")
        .get(handle, p, r, now);
      if (!row) throw new Invalid("handle", "Someone already has that name.");
      this.#db.prepare("INSERT INTO pages VALUES (?, ?, 1, ?)").run(row.id!, JSON.stringify(emptyDoc(handle)), now);
      return Number(row.id);
    });
    return { user: { id, handle }, recovery };
  }

  #account(rawHandle: unknown) {
    const handle = String(rawHandle ?? "").trim().replace(/^@/, "").toLowerCase().slice(0, 64);
    return this.#db.prepare("SELECT id, handle, password, recovery FROM users WHERE handle = ?").get(handle) as
      | (User & { password: string; recovery: string })
      | undefined;
  }

  async login(handle: unknown, password: unknown): Promise<User> {
    const row = this.#account(handle);
    const ok = await matches(String(password ?? "").slice(0, 200), row?.password ?? NOBODY);
    if (!row || !ok) throw new Invalid("password", "That name and password don't match.");
    return { id: row.id, handle: row.handle };
  }

  /** Sets a new password, signs out every device, and replaces the used code. */
  async recover(handle: unknown, code: unknown, rawPassword: unknown): Promise<{ user: User; recovery: string }> {
    const password = checkPassword(rawPassword);
    const row = this.#account(handle);
    const ok = await matches(normalCode(code), row?.recovery ?? NOBODY);
    if (!row || !ok) throw new Invalid("code", "That name and recovery code don't match.");
    const recovery = recoveryCode();
    const [p, r] = await Promise.all([hash(password), hash(normalCode(recovery))]);
    this.#tx(() => {
      const done = this.#db
        .prepare("UPDATE users SET password = ?, recovery = ? WHERE id = ? AND recovery = ?")
        .run(p, r, row.id, row.recovery);
      if (!done.changes) throw new Invalid("code", "That recovery code was already used.");
      this.#db.prepare("DELETE FROM sessions WHERE user = ?").run(row.id);
    });
    return { user: { id: row.id, handle: row.handle }, recovery };
  }

  async deleteAccount(user: User, password: unknown) {
    await this.login(user.handle, password);
    this.#db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  }

  openSession(user: User): { token: string; expires: number } {
    const token = randomBytes(32).toString("base64url");
    const expires = this.#now() + SESSION_DAYS * DAY;
    this.#db.prepare("DELETE FROM sessions WHERE expires < ?").run(this.#now());
    this.#db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(sha(token), user.id, expires);
    return { token, expires };
  }
  closeSession(token: string) {
    this.#db.prepare("DELETE FROM sessions WHERE token = ?").run(sha(token));
  }
  userFor(token: string | undefined): User | null {
    if (!token) return null;
    const row = this.#db
      .prepare("SELECT u.id, u.handle FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.expires > ?")
      .get(sha(token), this.#now());
    return row ? { id: Number(row.id), handle: String(row.handle) } : null;
  }

  page(userId: number): { doc: Doc; version: number; avatar: string | null } {
    const row = this.#db
      .prepare("SELECT p.doc, p.version, a.tag FROM pages p LEFT JOIN avatars a ON a.user = p.user WHERE p.user = ?")
      .get(userId)!;
    return { doc: JSON.parse(String(row.doc)), version: Number(row.version), avatar: row.tag ? String(row.tag) : null };
  }

  /** Returns null when another tab or device saved first; nothing is overwritten. */
  savePage(userId: number, raw: unknown, base: number): { doc: Doc; version: number } | null {
    const doc = parseDoc(raw);
    const done = this.#db
      .prepare("UPDATE pages SET doc = ?, version = version + 1, updated = ? WHERE user = ? AND version = ?")
      .run(JSON.stringify(doc), this.#now(), userId, base);
    return done.changes ? { doc, version: base + 1 } : null;
  }

  publicPage(handle: string): { user: User; doc: Doc; avatar: string | null } | null {
    const row = this.#db.prepare("SELECT id, handle FROM users WHERE handle = ?").get(handle.toLowerCase());
    if (!row) return null;
    const user = { id: Number(row.id), handle: String(row.handle) };
    const { doc, avatar } = this.page(user.id);
    return doc.published ? { user, doc, avatar } : null;
  }

  setAvatar(userId: number, bytes: Uint8Array | null): string | null {
    if (!bytes) {
      this.#db.prepare("DELETE FROM avatars WHERE user = ?").run(userId);
      return null;
    }
    if (bytes.length > 600_000) throw new Invalid("avatar", "That picture is too large.");
    const type = imageType(bytes);
    if (!type) throw new Invalid("avatar", "Use a JPEG, PNG or WebP picture.");
    const tag = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
    this.#db.prepare("INSERT OR REPLACE INTO avatars VALUES (?, ?, ?, ?)").run(userId, type, bytes, tag);
    return tag;
  }
  avatar(handle: string): { type: string; bytes: Uint8Array; tag: string } | null {
    const row = this.#db
      .prepare("SELECT a.type, a.bytes, a.tag FROM avatars a JOIN users u ON u.id = a.user WHERE u.handle = ?")
      .get(handle.toLowerCase());
    return row ? { type: String(row.type), bytes: row.bytes as Uint8Array, tag: String(row.tag) } : null;
  }

  /** Daily totals only: no visitor ids, addresses or timestamps are ever written. */
  hit(handle: string, kind: "view" | "click", detail: string) {
    const page = this.publicPage(handle);
    if (!page) return;
    const day = new Date(this.#now()).toISOString().slice(0, 10);
    const add = (k: string, key: string) =>
      this.#db
        .prepare("INSERT INTO hits VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1")
        .run(page.user.id, day, k, key);
    if (kind === "click") {
      const block = page.doc.blocks.find((b) => b.id === detail);
      if (block?.type === "link" && isLive(block, this.#now())) add("click", block.id);
      return;
    }
    add("view", "");
    const host = referrerHost(detail);
    if (!host) return;
    // Anyone can send a made-up referrer, so cap how many distinct ones a day can hold.
    const known = this.#db.prepare("SELECT count(*) AS n FROM hits WHERE user = ? AND day = ? AND kind = 'ref'").get(page.user.id, day)!;
    const exists = this.#db.prepare("SELECT 1 FROM hits WHERE user = ? AND day = ? AND kind = 'ref' AND key = ?").get(page.user.id, day, host);
    if (exists || Number(known.n) < 100) add("ref", host);
  }

  stats(userId: number, span = 30): Stats {
    const today = Date.parse(new Date(this.#now()).toISOString().slice(0, 10));
    const days = Array.from({ length: span }, (_, i) => ({
      day: new Date(today - (span - 1 - i) * DAY).toISOString().slice(0, 10), views: 0, clicks: 0,
    }));
    const byDay = new Map(days.map((d) => [d.day, d]));
    const links: Record<string, number> = {};
    const refs = new Map<string, number>();
    for (const row of this.#db.prepare("SELECT day, kind, key, n FROM hits WHERE user = ? AND day >= ?").iterate(userId, days[0].day)) {
      const day = byDay.get(String(row.day));
      const key = String(row.key);
      const n = Number(row.n);
      if (row.kind === "ref") refs.set(key, (refs.get(key) ?? 0) + n);
      else if (row.kind === "view") { if (day) day.views += n; }
      else {
        if (day) day.clicks += n;
        links[key] = (links[key] ?? 0) + n;
      }
    }
    const referrers = [...refs].map(([host, n]) => ({ host, n })).sort((a, b) => b.n - a.n).slice(0, 8);
    return { days, links, referrers };
  }

  close() {
    this.#db.close();
  }
}

function referrerHost(raw: string): string | null {
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "");
    return /^[a-z0-9.-]{3,100}$/.test(host) && host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

function imageType(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}
