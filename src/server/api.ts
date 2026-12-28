import "server-only";
import { PIECES, type Piece } from "../lib/doc.ts";
import * as a from "./admin.ts";
import * as s from "./store.ts";
import { live } from "./live.ts";
import { LIMITS, type Slot } from "./media.ts";
import { me, setTokens, tokens } from "./session.ts";

const { Oops } = s;
type Body = Record<string, unknown>;
type Ctx = { req: Request; body: Body; url: URL; ip: string; agent: string; rest: string };
type Open = (c: Ctx) => unknown;
type Closed = (c: Ctx, user: s.User) => unknown;

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");

const buckets = new Map<string, { n: number; until: number }>();
function limit(key: string, max: number, seconds: number) {
  const now = Date.now();
  if (buckets.size > 20_000) for (const [k, b] of buckets) if (b.until < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.until < now) return void buckets.set(key, { n: 1, until: now + seconds * 1000 });
  if (++b.n > max) throw new Oops("That's a lot of tries. Wait a few minutes and go again.", 429);
}

/** Sessions kept alongside this person's. Asked before anything is created or changed, so a full browser costs nobody a name or a code. */
async function others(handle: string) {
  const held = (await tokens()).filter((t) => { const u = s.sessionUser(t); return u && u.handle.toLowerCase() !== handle.trim().toLowerCase(); });
  if (held.length >= s.MAX_ACCOUNTS) throw new Oops("Three accounts are signed in already. Sign one out first.");
  return held;
}
const token = async () => (await tokens())[0] ?? "";

const open: Record<string, Open> = {
  "GET handle": ({ url }) => {
    const h = str(url.searchParams.get("h"), 40);
    const problem = s.handleState(h);
    return { free: !problem, problem };
  },
  "POST signup": async ({ body, ip, agent }) => {
    limit("signup:" + ip, 10, 3600);
    const held = await others(str(body.handle));
    const { user, code } = await s.signup(str(body.handle), str(body.password));
    await setTokens([s.openSession(user, agent), ...held]);
    return { handle: user.handle, code };
  },
  "POST login": async ({ body, ip, agent }) => {
    limit("login:" + ip, 20, 900);
    limit("login:" + str(body.handle).toLowerCase(), 20, 900);
    const held = await others(str(body.handle));
    const { user, needsCode } = await s.login(str(body.handle), str(body.password), str(body.code) || undefined);
    if (needsCode) return { needsCode: true };
    await setTokens([s.openSession(user, agent), ...held]);
    return { handle: user.handle };
  },
  "POST recover": async ({ body, ip, agent }) => {
    limit("recover:" + ip, 10, 3600);
    const held = await others(str(body.handle));
    const { user, code } = await s.recover(str(body.handle), str(body.code), str(body.password));
    await setTokens([s.openSession(user, agent), ...held]);
    return { handle: user.handle, code };
  },
  "POST logout": async () => {
    const [t, ...others] = await tokens();
    if (t) s.closeSession(t);
    await setTokens(others);
    return { more: others.length > 0 };
  },
  "POST switch": async ({ body }) => {
    const all = await tokens();
    const next = all.find((t) => s.sessionUser(t)?.handle === body.handle);
    if (!next) throw new Oops("That account isn't signed in here any more.", 401);
    await setTokens([next, ...all.filter((t) => t !== next)]);
    return {};
  },
  "POST hit": async ({ body, req, ip, agent }) => {
    const user = s.userByHandle(str(body.handle, 30));
    if (!user) return {};
    if ((await me())?.id === user.id) return { counted: false };
    const country = req.headers.get("cf-ipcountry") ?? req.headers.get("x-vercel-ip-country") ?? undefined;
    return { counted: s.hit(user, { kind: body.kind === "click" ? "click" : "view", key: str(body.key, 40), ref: str(body.ref), tz: str(body.tz, 60), country, ip, agent }) };
  },
  "GET live": async ({ url, ip }) => {
    limit("live:" + ip, 240, 60);
    return { card: await live(str(url.searchParams.get("kind"), 20), str(url.searchParams.get("id"), 80)) };
  },
  // Uploads from ShareX and other apps, signed with a key instead of a cookie.
  "POST upload": async ({ req, url }) => {
    const key = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    const user = key ? s.userByKey(key) : undefined;
    if (!user) throw new Oops("That upload key isn't valid.", 401);
    const file = await fileIn(req, "host");
    const f = s.saveFile(user, file.bytes, file.name, "host");
    return { url: `${origin(req, url)}/i/${f.id}`, raw: `${origin(req, url)}/u/${f.id}.${f.ext}` };
  },
};

const closed: Record<string, Closed> = {
  "PUT profile": ({ body }, u) => ({ doc: s.saveDoc(u, body.doc) }),
  "POST file": async ({ req, url }, u) => {
    const slot = str(url.searchParams.get("slot")) as Slot;
    if (!Object.hasOwn(LIMITS, slot)) throw new Oops("Unknown upload.");
    limit("file:" + u.id, 200, 3600);
    const file = await fileIn(req, slot);
    const f = s.saveFile(u, file.bytes, file.name, slot, str(url.searchParams.get("folder"), 40));
    if (slot !== "host") s.sweep(u);
    return { file: f, url: `/u/${f.id}.${f.ext}` };
  },
  "PATCH file": ({ rest, body }, u) => ({ ok: s.moveFile(u, rest, str(body.folder, 40), str(body.name, 120)) }),
  "DELETE file": ({ rest }, u) => s.dropFile(u, rest),
  "PUT embed": ({ body }, u) => s.saveEmbed(u, body as s.Embed),
  "POST key": (_, u) => ({ key: s.newApiKey(u) }),
  "POST paste": ({ body }, u) => ({ paste: s.savePaste(u, str(body.id, 20) || null, str(body.title, 100), str(body.body, 400_001)) }),
  "DELETE paste": ({ rest }, u) => s.dropPaste(u, rest),
  "POST template": ({ body }, u) => ({ id: s.shareTemplate(u, str(body.name), body.tags, body.visibility) }),
  "PATCH template": ({ rest, body }, u) => s.editTemplate(u, rest, str(body.name), body.tags, body.visibility),
  "DELETE template": ({ rest }, u) => s.dropTemplate(u, rest),
  "POST use": ({ body }, u) => {
    const pieces = (Array.isArray(body.pieces) ? body.pieces : []).filter((p): p is Piece => typeof p === "string" && Object.hasOwn(PIECES, p));
    if (!pieces.length) throw new Oops("Pick at least one part to use.");
    return { doc: s.applyTemplate(u, str(body.id, 20), pieces) };
  },
  "GET stats": ({ url }, u) => s.stats(u, Math.min(365, Math.max(7, Number(url.searchParams.get("days")) || 30))),
  "POST alias": ({ body }, u) => (s.addAlias(u, str(body.name, 40)), { aliases: s.aliasesOf(u) }),
  "DELETE alias": ({ rest }, u) => (s.dropAlias(u, rest), { aliases: s.aliasesOf(u) }),
  "POST rename": async ({ body }, u) => (await s.confirmPassword(u, str(body.password)), s.rename(u, str(body.handle, 40)), {}),
  "POST password": async ({ body }, u) => (await s.confirmPassword(u, str(body.password)), await s.setPassword(u, str(body.next), await token()), {}),
  "POST recovery": async ({ body }, u) => (await s.confirmPassword(u, str(body.password)), { code: await s.newRecovery(u) }),
  "POST totp": async ({ body }, u) => {
    if (body.step === "start") return s.startTotp(u);
    if (body.step === "enable") return { codes: s.enableTotp(u, str(body.secret), str(body.code)) };
    await s.confirmPassword(u, str(body.password));
    s.disableTotp(u);
    return {};
  },
  "DELETE session": ({ rest }, u) => s.revoke(u, rest),
  "GET export": (_, u) => new Response(JSON.stringify(s.exportAll(u), null, 2), { headers: { "content-type": "application/json", "content-disposition": `attachment; filename="alrighty-${u.handle}.json"` } }),
  "POST delete": async ({ body }, u) => {
    await s.confirmPassword(u, str(body.password));
    const t = await token();
    s.deleteUser(u);
    await setTokens((await tokens()).filter((x) => x !== t));
    return {};
  },
};

/** Everyone else is told there's nothing here. */
const admin: Record<string, Closed> = {
  "GET admin": ({ url }) => {
    const show = url.searchParams.get("show") as a.Show;
    return a.people(str(url.searchParams.get("q"), 60), a.SHOWS.includes(show) ? show : "all", Number(url.searchParams.get("page")));
  },
  "POST admin": ({ body, rest }, u) => {
    const who = s.userById(Number(body.id));
    if (!who) throw new Oops("That account is gone.", 404);
    if (rest === "verify") a.verify(u, who, body.on === true);
    else if (rest === "staff" || rest === "developer") a.setRole(u, who, rest, body.on === true);
    else if (rest === "badge") a.dropBadge(u, who, str(body.badge, 40));
    else if (rest === "suspend") a.suspend(u, who, body.on === true ? str(body.reason, 200) : null);
    else if (rest === "delete") {
      if (str(body.handle).trim().toLowerCase() !== who.handle) throw new Oops("That isn't the name of this account, so nothing was deleted.");
      a.erase(u, who);
      return { gone: true, log: a.log() };
    } else throw new Oops("There's nothing here.", 404);
    return { person: a.describe(who), log: a.log() };
  },
};

async function fileIn(req: Request, slot: Slot) {
  const size = Number(req.headers.get("content-length"));
  if (!size || size > LIMITS[slot].max + 100_000) throw new Oops(`That file is over the ${Math.round(LIMITS[slot].max / 1048576)} MB limit.`, 413);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new Oops("No file arrived. Try again.");
  return { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) };
}
export const origin = (req: Request, url: URL) => process.env.ALRIGHTY_URL ?? `${req.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1)}://${req.headers.get("x-forwarded-host") ?? req.headers.get("host")}`;

export async function handle(req: Request, path: string[]): Promise<Response> {
  const url = new URL(req.url);
  const name = `${req.method} ${path[0]}`;
  const fail = (error: string, status: number) => Response.json({ error }, { status });
  try {
    const own = Object.hasOwn(open, name), locked = Object.hasOwn(closed, name), staff = Object.hasOwn(admin, name);
    if (!own && !locked && !staff) return fail("There's nothing here.", 404);
    // Browsers name the page a request came from. Anything but our own is turned away.
    const from = req.headers.get("origin");
    if (req.method !== "GET" && name !== "POST upload" && from && new URL(from).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))) return fail("That request came from another site.", 403);
    const isJson = req.headers.get("content-type")?.startsWith("application/json");
    const parsed: unknown = isJson ? await req.json().catch(() => null) : null;
    const body = (parsed && typeof parsed === "object" ? parsed : {}) as Body;
    const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local").trim();
    const ctx: Ctx = { req, body, url, ip, agent: req.headers.get("user-agent") ?? "", rest: path[1] ?? "" };
    let out: unknown;
    if (own) out = await open[name](ctx);
    else {
      const user = await me();
      if (staff && !(user && a.isAdmin(user))) return fail("There's nothing here.", 404);
      if (!user) return fail("You've been signed out. Sign in and try again.", 401);
      out = await (staff ? admin : closed)[name](ctx, user);
    }
    return out instanceof Response ? out : Response.json(out && typeof out === "object" ? out : { ok: true });
  } catch (e) {
    if (e instanceof Oops) return fail(e.message, e.status);
    console.error(name, e);
    return fail("Something broke on our side. Try again in a moment.", 500);
  }
}
