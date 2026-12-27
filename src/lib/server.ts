import "server-only";
import { cookies } from "next/headers";
import { join } from "node:path";
import { isInvalid } from "./doc.ts";
import { Store, type User } from "./store.ts";

const COOKIE = "alrighty";

// Kept on globalThis so dev reloads don't open the database again.
const shared = globalThis as unknown as { store?: Store; buckets?: Map<string, { n: number; reset: number }>; swept?: number };
export const store = () => (shared.store ??= new Store(process.env.ALRIGHTY_DB ?? join(process.cwd(), "data", "alrighty.db")));

export async function currentUser(): Promise<User | null> {
  return store().userFor((await cookies()).get(COOKIE)?.value);
}
export async function signIn(user: User) {
  const { token, expires } = store().openSession(user);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: new Date(expires),
    secure: process.env.NODE_ENV === "production" && process.env.ALRIGHTY_INSECURE_COOKIE !== "1",
  });
}
export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) store().closeSession(token);
  jar.delete(COOKIE);
}

export class Refused extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new Refused(401, "Sign in first.");
  return user;
}

/** Fixed window, per process. The proxy in front must set X-Forwarded-For; its last entry is the one it saw. */
export function limit(req: Request, name: string, max: number, minutes: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const buckets = (shared.buckets ??= new Map());
  const now = Date.now();
  if (now - (shared.swept ?? 0) > 60_000) {
    shared.swept = now;
    for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  }
  const key = `${name} ${ip}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) buckets.set(key, { n: 1, reset: now + minutes * 60_000 });
  else if (++bucket.n > max) throw new Refused(429, "Too many tries. Wait a few minutes.");
}

/** Wraps a route: same-origin check for writes, and errors as { error, field }. */
export function route<C>(work: (req: Request, ctx: C) => Promise<Response | object | void>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        if (origin && URL.parse(origin)?.host !== req.headers.get("host")) throw new Refused(403, "Cross-site request refused.");
      }
      const out = await work(req, ctx);
      return out instanceof Response ? out : Response.json(out ?? { ok: true });
    } catch (e) {
      if (isInvalid(e)) return Response.json({ error: e.message, field: e.field }, { status: 422 });
      if (e instanceof Refused) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Something broke on our side. Try again." }, { status: 500 });
    }
  };
}

export async function body(req: Request, max = 200_000): Promise<any> {
  const text = new TextDecoder().decode(await bytes(req, max));
  try {
    return JSON.parse(text) ?? {};
  } catch {
    throw new Refused(400, "Expected JSON.");
  }
}
export async function bytes(req: Request, max: number): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of (req.body ?? []) as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > max) throw new Refused(413, "That's too large.");
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}
