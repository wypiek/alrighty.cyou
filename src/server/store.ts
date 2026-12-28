import { randomBytes } from "node:crypto";
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ct from "countries-and-timezones";
import { applyPieces, assetsIn, forgery, handleProblem, lookOf, parseDoc, type Doc, type Piece } from "../lib/doc.ts";
import { newDoc } from "../lib/presets.ts";
import { checkSecret, hashSecret, phrase, sha, shortId, token, totpOk, totpSecret } from "./crypto.ts";
import { DATA, db } from "./db.ts";
import { LIMITS, sniff, type Slot } from "./media.ts";
import { indexed } from "./mp3.ts";

const DAY = 86_400_000;
export const SESSION_DAYS = 28;
export const MAX_ACCOUNTS = 3;
export const ALIASES = 5;
const QUOTA = Number(process.env.ALRIGHTY_QUOTA_MB ?? 1024) * 1048576;
const EARLY = 1000;

/** Whether the public can see what this account made. */
export const visible = (u: User | null | undefined): u is User => !!u && u.suspended === null;
const open = (u: User) => {
  if (u.suspended !== null) throw new Oops(`This account has been suspended.${u.suspended ? ` Reason: ${u.suspended}` : ""}`, 403);
};

/** A problem worth showing to the person who caused it. */
export class Oops extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export type User = {
  id: number; handle: string; password: string; recovery: string; created: number; doc: string; updated: number;
  views: number; board: number; totp: string | null; codes: string | null; api: string | null; embed: string; staff: number;
  verified: number; developer: number; owner: number;
  /** Why the account was closed off, or null. */
  suspended: string | null;
};
export type FileRow = { id: string; user: number; ext: string; mime: string; size: number; name: string; folder: string; hosted: number; created: number; views: number; tuned: number };
export type Embed = { title: string; description: string; color: string };

export const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

// ---- accounts ----

export const userById = (id: number) => db().get<User>("SELECT * FROM users WHERE id = ?", id);
export const userByHandle = (h: string) => db().get<User>("SELECT * FROM users WHERE handle = ?", h.toLowerCase());
export function findPage(name: string): { user: User; alias: boolean } | null {
  const user = userByHandle(name);
  if (user) return { user, alias: false };
  const a = db().get<{ user: number }>("SELECT user FROM aliases WHERE name = ?", name.toLowerCase());
  return a ? { user: userById(a.user)!, alias: true } : null;
}
export function handleState(raw: string): string | null {
  return handleProblem(raw) ?? (findPage(raw) ? "Someone already has that one." : null);
}
function passwordProblem(p: string) {
  if (p.length < 8) return "Use at least 8 characters for the password.";
  if (p.length > 200) return "That password is too long.";
  return null;
}
const must = (problem: string | null) => {
  if (problem) throw new Oops(problem);
};

export async function signup(handleRaw: string, password: string) {
  const handle = handleRaw.trim().toLowerCase();
  must(handleState(handle));
  must(passwordProblem(password));
  const code = phrase();
  const [p, r] = await Promise.all([hashSecret(password), hashSecret(code)]);
  must(handleState(handle)); // hashing took a moment, so look again
  const now = Date.now();
  db().run("INSERT INTO users (handle, password, recovery, created, doc, updated) VALUES (?,?,?,?,?,?)", handle, p, r, now, JSON.stringify(newDoc(handleRaw.trim())), now);
  return { user: userByHandle(handle)!, code };
}
export async function login(handle: string, password: string, code?: string) {
  const user = userByHandle(handle.trim());
  const ok = user ? await checkSecret(password, user.password) : (await hashSecret(password), false);
  if (!user || !ok) throw new Oops("That name and password don't match.", 401);
  open(user);
  if (user.totp) {
    if (!code) return { user, needsCode: true };
    if (!totpOk(user.totp, code) && !spendCode(user, code)) throw new Oops("That code isn't right. Try the newest one.", 401);
  }
  return { user, needsCode: false };
}
function spendCode(user: User, code: string) {
  const codes: string[] = JSON.parse(user.codes ?? "[]");
  const i = codes.indexOf(sha(code.trim().toLowerCase()));
  if (i < 0) return false;
  codes.splice(i, 1);
  db().run("UPDATE users SET codes = ? WHERE id = ?", JSON.stringify(codes), user.id);
  return true;
}
export async function recover(handle: string, code: string, password: string) {
  must(passwordProblem(password));
  const user = userByHandle(handle.trim());
  const ok = user ? await checkSecret(code.trim().toLowerCase(), user.recovery) : (await hashSecret(code), false);
  if (!user || !ok) throw new Oops("That name and recovery code don't match.", 401);
  open(user);
  const next = phrase();
  const [p, r] = await Promise.all([hashSecret(password), hashSecret(next)]);
  db().run("UPDATE users SET password = ?, recovery = ?, totp = NULL, codes = NULL WHERE id = ?", p, r, user.id);
  db().run("DELETE FROM sessions WHERE user = ?", user.id);
  return { user, code: next };
}
export async function confirmPassword(user: User, password: string) {
  if (!(await checkSecret(password, user.password))) throw new Oops("That isn't your current password.", 403);
}
export async function setPassword(user: User, password: string, keep: string) {
  must(passwordProblem(password));
  db().run("UPDATE users SET password = ? WHERE id = ?", await hashSecret(password), user.id);
  db().run("DELETE FROM sessions WHERE user = ? AND token != ?", user.id, sha(keep));
}
export async function newRecovery(user: User) {
  const code = phrase();
  db().run("UPDATE users SET recovery = ? WHERE id = ?", await hashSecret(code), user.id);
  return code;
}
export function rename(user: User, handle: string) {
  const h = handle.trim().toLowerCase();
  if (h === user.handle) return;
  const own = db().get("SELECT 1 FROM aliases WHERE name = ? AND user = ?", h, user.id);
  must(own ? null : handleState(h));
  db().tx(() => {
    if (own) db().run("DELETE FROM aliases WHERE name = ?", h);
    // Verified was given to the old name, so it doesn't come along to a new one.
    db().run("UPDATE users SET handle = ?, verified = 0 WHERE id = ?", h, user.id);
  });
}
export function deleteUser(user: User) {
  const files = db().all<FileRow>("SELECT * FROM files WHERE user = ?", user.id);
  db().run("DELETE FROM users WHERE id = ?", user.id);
  for (const f of files) rmSync(join(DATA, "files", f.id), { force: true });
}

// ---- two-step sign in ----

export const startTotp = (user: User) => {
  const secret = totpSecret();
  return { secret, uri: `otpauth://totp/alrighty.cyou:${user.handle}?secret=${secret}&issuer=alrighty.cyou` };
};
export function enableTotp(user: User, secret: string, code: string) {
  if (!/^[A-Z2-7]{32}$/.test(secret) || !totpOk(secret, code)) throw new Oops("That code isn't right. Try the newest one.");
  const codes = Array.from({ length: 8 }, () => shortId(10));
  db().run("UPDATE users SET totp = ?, codes = ? WHERE id = ?", secret, JSON.stringify(codes.map(sha)), user.id);
  return codes;
}
export const disableTotp = (user: User) => db().run("UPDATE users SET totp = NULL, codes = NULL WHERE id = ?", user.id);

// ---- sessions ----

export function openSession(user: User, agent: string) {
  const t = token();
  const now = Date.now();
  db().run("DELETE FROM sessions WHERE seen < ?", now - SESSION_DAYS * DAY);
  db().run("INSERT INTO sessions VALUES (?,?,?,?,?)", sha(t), user.id, now, now, agent.slice(0, 200));
  return t;
}
export function sessionUser(t: string): User | null {
  const s = db().get<{ user: number; seen: number }>("SELECT user, seen FROM sessions WHERE token = ?", sha(t));
  if (!s || s.seen < Date.now() - SESSION_DAYS * DAY) return null;
  if (s.seen < Date.now() - 3600_000) db().run("UPDATE sessions SET seen = ? WHERE token = ?", Date.now(), sha(t));
  const user = userById(s.user);
  return visible(user) ? user : null;
}
export const closeSession = (t: string) => db().run("DELETE FROM sessions WHERE token = ?", sha(t));
export const sessionsOf = (user: User, current: string) =>
  db().all<{ token: string; created: number; seen: number; agent: string }>("SELECT * FROM sessions WHERE user = ? ORDER BY seen DESC", user.id)
    .map((s) => ({ id: s.token.slice(0, 16), created: s.created, seen: s.seen, agent: s.agent, current: s.token === sha(current) }));
export const revoke = (user: User, id: string) => db().run("DELETE FROM sessions WHERE user = ? AND substr(token,1,16) = ?", user.id, id);

// ---- profile ----

export const docOf = (user: User): Doc => parseDoc(JSON.parse(user.doc));
function onlyOwn(user: User, doc: Doc): Doc {
  // A profile may use its own files, and those it took from a template.
  const missing = assetsIn(doc).filter((id) => !db().get("SELECT 1 FROM files WHERE id = ?", id));
  if (!missing.length) return doc;
  const gone = new RegExp(`"/u/(?:${missing.join("|")})\\.\\w+"`, "g");
  return parseDoc(JSON.parse(JSON.stringify(doc).replace(gone, '""')));
}
export function saveDoc(user: User, input: unknown): Doc {
  must(forgery(input));
  const doc = onlyOwn(user, parseDoc(input));
  const body = JSON.stringify(doc);
  if (body.length > 200_000) throw new Oops("That's more than one page can hold. Trim some text or links.");
  db().run("UPDATE users SET doc = ?, updated = ?, board = ? WHERE id = ?", body, Date.now(), doc.show.board ? 1 : 0, user.id);
  return doc;
}
export const aliasesOf = (user: User) => db().all<{ name: string }>("SELECT name FROM aliases WHERE user = ? ORDER BY name", user.id).map((a) => a.name);
export function addAlias(user: User, name: string) {
  must(handleState(name));
  if (aliasesOf(user).length >= ALIASES) throw new Oops(`You can hold ${ALIASES} extra names.`);
  db().run("INSERT INTO aliases VALUES (?,?)", name.toLowerCase(), user.id);
}
export const dropAlias = (user: User, name: string) => db().run("DELETE FROM aliases WHERE user = ? AND name = ?", user.id, name);

/** Badges come from what an account has done. None are for sale. The first four are given by hand: see admin.ts. */
export function earnedBadges(user: User): string[] {
  const n = (sql: string) => db().get<{ n: number }>(sql, user.id)?.n ?? 0;
  const out: string[] = [];
  if (user.owner) out.push("owner");
  if (user.verified) out.push("verified");
  if (user.developer) out.push("developer");
  if (user.staff) out.push("staff");
  if (user.id <= EARLY) out.push("early");
  if (Date.now() - user.created > 365 * DAY) out.push("year");
  if (user.views >= 100) out.push("hundred");
  if (user.views >= 10_000) out.push("tenk");
  if (user.views >= 1_000_000) out.push("million");
  if (n("SELECT coalesce(sum(uses),0) n FROM templates WHERE user = ?") >= 1) out.push("maker");
  if (n("SELECT count(*) n FROM files WHERE hosted = 1 AND user = ?") >= 10) out.push("host");
  if (user.totp) out.push("locked");
  if (n("SELECT 1 n FROM hits WHERE user = ? AND kind = 'view' AND substr(day,6,2) = '12' LIMIT 1")) out.push("winter");
  return out;
}

// ---- files ----

export function saveFile(user: User, bytes: Buffer, name: string, slot: Slot, folder = ""): FileRow {
  const limit = LIMITS[slot];
  if (bytes.length > limit.max) throw new Oops(`That file is over the ${Math.round(limit.max / 1048576)} MB limit.`, 413);
  const type = sniff(bytes);
  if (!type || !limit.kinds.includes(type.kind)) throw new Oops(`That file type won't work here. Use ${limit.say}.`, 415);
  const used = db().get<{ n: number }>("SELECT coalesce(sum(size),0) n FROM files WHERE user = ?", user.id)!.n;
  if (used + bytes.length > QUOTA) throw new Oops("You're out of storage. Delete some files first.", 413);
  const id = shortId(10);
  // Hosted files are kept exactly as they came.
  if (type.ext === "mp3" && slot !== "host") bytes = indexed(bytes);
  writeFileSync(join(DATA, "files", id), bytes, { flag: "wx" });
  db().run("INSERT INTO files (id,user,ext,mime,size,name,folder,hosted,created,tuned) VALUES (?,?,?,?,?,?,?,?,?,1)",
    id, user.id, type.ext, type.mime, bytes.length, name.slice(0, 120) || "untitled", folder.slice(0, 40), slot === "host" ? 1 : 0, Date.now());
  return fileById(id)!;
}
export const fileById = (id: string) => db().get<FileRow>("SELECT f.* FROM files f JOIN users u ON u.id = f.user WHERE f.id = ? AND (f.hosted = 0 OR u.suspended IS NULL)", id);
/** Songs from before uploads were checked get their index the first time they're played. */
export function tune(f: FileRow) {
  if (f.tuned || f.hosted || f.ext !== "mp3") return;
  const path = join(DATA, "files", f.id);
  try {
    const was = readFileSync(path), now = indexed(was);
    if (now !== was) {
      writeFileSync(path + ".new", now);
      renameSync(path + ".new", path);
    }
    db().run("UPDATE files SET tuned = 1, size = ? WHERE id = ?", now.length, f.id);
  } catch (e) {
    console.error(`Couldn't check the length of ${f.id}:`, e);
  }
}
export const filesOf = (user: User) => db().all<FileRow>("SELECT * FROM files WHERE user = ? AND hosted = 1 ORDER BY created DESC", user.id);
export const storage = (user: User) => ({ used: db().get<{ n: number }>("SELECT coalesce(sum(size),0) n FROM files WHERE user = ?", user.id)!.n, quota: QUOTA });
export const moveFile = (user: User, id: string, folder: string, name: string) =>
  db().run("UPDATE files SET folder = ?, name = ? WHERE id = ? AND user = ?", folder.slice(0, 40), name.slice(0, 120) || "untitled", id, user.id);
export function dropFile(user: User, id: string) {
  if (db().run("DELETE FROM files WHERE id = ? AND user = ?", id, user.id)) rmSync(join(DATA, "files", id), { force: true });
}
/** Uploads nobody's profile or template points at any more. */
export function sweep(user: User) {
  const used = new Set<string>();
  for (const r of db().all<{ doc: string }>("SELECT doc FROM users UNION ALL SELECT doc FROM templates")) for (const a of assetsIn(JSON.parse(r.doc))) used.add(a);
  const old = Date.now() - DAY;
  for (const f of db().all<FileRow>("SELECT * FROM files WHERE user = ? AND hosted = 0 AND created < ?", user.id, old)) if (!used.has(f.id)) dropFile(user, f.id);
}
export const seenFile = (id: string) => db().run("UPDATE files SET views = views + 1 WHERE id = ?", id);
export const embedOf = (user: User): Embed => ({ title: "", description: "", color: "#ff6a45", ...JSON.parse(user.embed) });
export const saveEmbed = (user: User, e: Embed) =>
  db().run("UPDATE users SET embed = ? WHERE id = ?", JSON.stringify({ title: String(e.title ?? "").slice(0, 80), description: String(e.description ?? "").slice(0, 200), color: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : "#7ab8ff" }), user.id);
export function newApiKey(user: User) {
  const key = "al_" + token();
  db().run("UPDATE users SET api = ? WHERE id = ?", sha(key), user.id);
  return key;
}
export const userByKey = (key: string) => db().get<User>("SELECT * FROM users WHERE api = ? AND suspended IS NULL", sha(key));

// ---- pastes ----

export type Paste = { id: string; user: number; title: string; body: string; created: number; updated: number; views: number };
export const pasteById = (id: string) => db().get<Paste>("SELECT p.* FROM pastes p JOIN users u ON u.id = p.user WHERE p.id = ? AND u.suspended IS NULL", id);
export const pastesOf = (user: User) => db().all<Paste>("SELECT * FROM pastes WHERE user = ? ORDER BY updated DESC", user.id);
export function savePaste(user: User, id: string | null, title: string, body: string) {
  if (!body.trim()) throw new Oops("There's nothing in that paste yet.");
  if (body.length > 400_000) throw new Oops("Pastes stop at 400,000 characters.");
  const now = Date.now();
  if (id) {
    if (!db().run("UPDATE pastes SET title = ?, body = ?, updated = ? WHERE id = ? AND user = ?", title.slice(0, 100), body, now, id, user.id)) throw new Oops("That paste is gone.", 404);
    return pasteById(id)!;
  }
  const next = shortId(8);
  db().run("INSERT INTO pastes (id,user,title,body,created,updated) VALUES (?,?,?,?,?,?)", next, user.id, title.slice(0, 100), body, now, now);
  return pasteById(next)!;
}
export const dropPaste = (user: User, id: string) => db().run("DELETE FROM pastes WHERE id = ? AND user = ?", id, user.id);
export const seenPaste = (id: string) => db().run("UPDATE pastes SET views = views + 1 WHERE id = ?", id);

// ---- templates ----

type TemplateRow = { id: string; user: number; name: string; tags: string; visibility: string; doc: string; created: number; uses: number; handle: string };
export type Template = { id: string; name: string; tags: string[]; visibility: "public" | "unlisted" | "private"; doc: Doc; created: number; uses: number; handle: string };
const toTemplate = (r: TemplateRow): Template => ({ id: r.id, name: r.name, tags: JSON.parse(r.tags), visibility: r.visibility as Template["visibility"], doc: parseDoc(JSON.parse(r.doc)), created: r.created, uses: r.uses, handle: r.handle });
const T = "SELECT t.*, u.handle FROM templates t JOIN users u ON u.id = t.user AND u.suspended IS NULL ";
export function templates(q = "", sort = "popular") {
  const like = `%${q.toLowerCase().replace(/[%_\\]/g, "\\$&")}%`;
  return db().all<TemplateRow>(`${T} WHERE t.visibility = 'public' AND (lower(t.name) LIKE ? ESCAPE '\\' OR t.tags LIKE ? ESCAPE '\\' OR u.handle LIKE ? ESCAPE '\\') ORDER BY ${sort === "new" ? "t.created" : "t.uses"} DESC, t.created DESC LIMIT 60`, like, like, like).map(toTemplate);
}
export const templatesOf = (user: User) => db().all<TemplateRow>(`${T} WHERE t.user = ? ORDER BY t.created DESC`, user.id).map(toTemplate);
export const recentTemplates = (user: User) => db().all<TemplateRow>(`${T} JOIN template_uses x ON x.template = t.id WHERE x.user = ? AND (t.visibility != 'private' OR t.user = x.user) ORDER BY x.at DESC LIMIT 6`, user.id).map(toTemplate);
export function templateById(id: string, viewer?: User | null) {
  const r = db().get<TemplateRow>(`${T} WHERE t.id = ?`, id);
  return !r || (r.visibility === "private" && r.user !== viewer?.id) ? null : toTemplate(r);
}
const cleanTags = (tags: unknown) => (Array.isArray(tags) ? tags : []).map((t) => String(t).toLowerCase().replace(/[^a-z0-9 -]/g, "").trim().slice(0, 20)).filter(Boolean).slice(0, 5);
const vis = (v: unknown) => (v === "unlisted" || v === "private" ? v : "public");
export function shareTemplate(user: User, name: string, tags: unknown, visibility: unknown) {
  if (!name.trim()) throw new Oops("Give the template a name.");
  if (templatesOf(user).length >= 20) throw new Oops("You can keep 20 templates. Delete one to make room.");
  const id = shortId(8);
  db().run("INSERT INTO templates (id,user,name,tags,visibility,doc,created) VALUES (?,?,?,?,?,?,?)", id, user.id, name.trim().slice(0, 40), JSON.stringify(cleanTags(tags)), vis(visibility), JSON.stringify(lookOf(docOf(user))), Date.now());
  return id;
}
export const editTemplate = (user: User, id: string, name: string, tags: unknown, visibility: unknown) =>
  db().run("UPDATE templates SET name = ?, tags = ?, visibility = ? WHERE id = ? AND user = ?", name.trim().slice(0, 40) || "Untitled", JSON.stringify(cleanTags(tags)), vis(visibility), id, user.id);
export const dropTemplate = (user: User, id: string) => db().run("DELETE FROM templates WHERE id = ? AND user = ?", id, user.id);
export function applyTemplate(user: User, id: string, pieces: Piece[]) {
  const t = templateById(id, user);
  if (!t) throw new Oops("That template is gone.", 404);
  const doc = saveDoc(user, applyPieces(docOf(user), t.doc, pieces));
  const first = db().run("INSERT OR IGNORE INTO template_uses VALUES (?,?,?)", user.id, id, Date.now());
  if (!first) db().run("UPDATE template_uses SET at = ? WHERE user = ? AND template = ?", Date.now(), user.id, id);
  else if (t.handle !== user.handle) db().run("UPDATE templates SET uses = uses + 1 WHERE id = ?", id);
  return doc;
}

// ---- numbers ----

function salt(d: string) {
  const s = db().get<{ salt: string }>("SELECT salt FROM salts WHERE day = ?", d);
  if (s) return s.salt;
  // Yesterday's salt goes away with its marks, so nothing links a visitor across days.
  db().run("DELETE FROM salts WHERE day < ?", d);
  db().run("DELETE FROM seen WHERE day < ?", d);
  const next = randomBytes(16).toString("hex");
  db().run("INSERT OR IGNORE INTO salts VALUES (?,?)", d, next);
  return next;
}
const bump = (user: number, kind: string, key: string) =>
  db().run("INSERT INTO hits VALUES (?,?,?,?,1) ON CONFLICT DO UPDATE SET n = n + 1", user, day(), kind, key.slice(0, 80));

export function deviceOf(agent: string) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(agent)) return "Tablet";
  if (/mobi|iphone|android/i.test(agent)) return "Phone";
  return "Computer";
}
export const isBot = (agent: string) => !agent || /bot|crawl|spider|preview|slurp|headless(?!chrome)|curl|wget|python|facebookexternalhit/i.test(agent);

export type Hit = { kind: "view" | "click"; key?: string; ref?: string; tz?: string; country?: string; ip: string; agent: string };
/** Counts one visit per person per day. Returns false when it was not counted. */
export function hit(user: User, h: Hit): boolean {
  if (isBot(h.agent)) return false;
  const d = day();
  const fresh = (what: string) => db().run("INSERT OR IGNORE INTO seen VALUES (?,?)", d, sha([salt(d), h.ip, h.agent, user.id, what].join("|")).slice(0, 24)) > 0;
  if (h.kind === "click") {
    if (!h.key || !docOf(user).links.some((l) => l.id === h.key) || !fresh("c:" + h.key)) return false;
    bump(user.id, "click", h.key);
    return true;
  }
  if (!fresh("v")) return false;
  db().tx(() => {
    db().run("UPDATE users SET views = views + 1 WHERE id = ?", user.id);
    bump(user.id, "view", "");
    bump(user.id, "device", deviceOf(h.agent));
    let ref = "Direct";
    try {
      if (h.ref) ref = new URL(h.ref).hostname.replace(/^www\./, "") || "Direct";
    } catch {}
    bump(user.id, "ref", ref);
    // The proxy's country if there is one, else the country the visitor's time zone belongs to.
    const code = h.country && /^[A-Z]{2}$/.test(h.country) && h.country !== "XX" ? h.country : h.tz ? ct.getTimezone(h.tz)?.countries[0] : undefined;
    bump(user.id, "country", (code && ct.getCountry(code)?.name) || "Unknown");
  });
  return true;
}

export type Stats = {
  days: { day: string; views: number; clicks: number }[];
  views: number; clicks: number; prevViews: number; prevClicks: number; total: number;
  devices: Row[]; refs: Row[]; countries: Row[]; links: Row[];
};
type Row = { key: string; n: number };
export function stats(user: User, span: number): Stats {
  const from = day(Date.now() - (span - 1) * DAY);
  const before = day(Date.now() - (2 * span - 1) * DAY);
  const sum = (kind: string, a: string, b: string) => db().get<{ n: number }>("SELECT coalesce(sum(n),0) n FROM hits WHERE user = ? AND kind = ? AND day >= ? AND day < ?", user.id, kind, a, b)!.n;
  const top = (kind: string) => db().all<Row>("SELECT key, sum(n) n FROM hits WHERE user = ? AND kind = ? AND day >= ? GROUP BY key ORDER BY n DESC LIMIT 12", user.id, kind, from);
  const per = db().all<{ day: string; kind: string; n: number }>("SELECT day, kind, sum(n) n FROM hits WHERE user = ? AND kind IN ('view','click') AND day >= ? GROUP BY day, kind", user.id, from);
  const at = (d: string, k: string) => per.find((p) => p.day === d && p.kind === k)?.n ?? 0;
  const days = Array.from({ length: span }, (_, i) => day(Date.now() - (span - 1 - i) * DAY)).map((d) => ({ day: d, views: at(d, "view"), clicks: at(d, "click") }));
  return { days, views: sum("view", from, "9"), clicks: sum("click", from, "9"), prevViews: sum("view", before, from), prevClicks: sum("click", before, from), total: user.views, devices: top("device"), refs: top("ref"), countries: top("country"), links: top("click") };
}
export const leaderboard = () =>
  db().all<User>("SELECT * FROM users WHERE board = 1 AND views > 0 AND suspended IS NULL ORDER BY views DESC, id LIMIT 100").map((u) => {
    const d = docOf(u);
    return { handle: u.handle, name: d.name || u.handle, avatar: d.avatar, accent: d.color.accent, views: u.views };
  });

export function exportAll(user: User) {
  return {
    handle: user.handle, created: new Date(user.created).toISOString(), views: user.views, profile: docOf(user), aliases: aliasesOf(user),
    pastes: pastesOf(user).map(({ user: _, ...p }) => p),
    files: db().all<FileRow>("SELECT * FROM files WHERE user = ?", user.id).map((f) => ({ url: `/u/${f.id}.${f.ext}`, name: f.name, size: f.size })),
    templates: templatesOf(user), hits: db().all("SELECT day, kind, key, n FROM hits WHERE user = ?", user.id),
  };
}
