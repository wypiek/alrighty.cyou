import { db } from "./db.ts";
import { aliasesOf, deleteUser, docOf, findPage, Oops, userById, type User } from "./store.ts";

/** The owner, staff and developers get the panel. Only the script on the server can make someone the owner. */
export const isAdmin = (u: User) => !!(u.owner || u.staff || u.developer);

export type Role = "owner" | "staff" | "developer";
/** Whoever is doing it: someone in the panel, or the script, which may do anything. */
export const SERVER = "the server";
export type By = User | typeof SERVER;
/** Nobody but the owner touches the owner's account, not even another owner. */
function may(by: By, u: User) {
  if (by !== SERVER && u.owner && by.id !== u.id) throw new Oops("Only the owner can change the owner's account.", 403);
}
/** The bigger things, which only the owner can do to staff and developers. */
function mayFully(by: By, u: User) {
  may(by, u);
  if (by !== SERVER && !by.owner && isAdmin(u)) throw new Oops("Only the owner can do that to staff and developers.", 403);
}

export type Person = {
  id: number; handle: string; name: string; avatar: string; created: number; views: number; aliases: string[]; twoStep: boolean;
  owner: boolean; verified: boolean; staff: boolean; developer: boolean; suspended: string | null;
  badges: { id: string; name: string; icon: string; image: string; color: string }[];
};
export type Done = { at: number; by: string; what: string; who: string };
export const SHOWS = ["all", "verified", "team", "badges", "suspended"] as const;
export type Show = (typeof SHOWS)[number];
export const PAGE = 30;

const person = (u: User): Person => {
  const d = docOf(u);
  return {
    id: u.id, handle: u.handle, name: d.name || u.handle, avatar: d.avatar, created: u.created, views: u.views, aliases: aliasesOf(u), twoStep: !!u.totp,
    owner: !!u.owner, verified: !!u.verified, staff: !!u.staff, developer: !!u.developer, suspended: u.suspended, badges: d.badges.custom,
  };
};
const note = (by: By, what: string, who: string) => void db().run("INSERT INTO admin_log VALUES (?,?,?,?)", Date.now(), by === SERVER ? by : by.handle, what, who);

const WHERE: Record<Show, string> = {
  all: "1", verified: "verified = 1", team: "(owner = 1 OR staff = 1 OR developer = 1)",
  badges: "json_extract(doc, '$.badges.custom[0].id') IS NOT NULL", suspended: "suspended IS NOT NULL",
};
export function people(q = "", show: Show = "all", page = 0) {
  const like = `%${q.trim().toLowerCase().replace(/^@/, "").replace(/[%_\\]/g, "\\$&")}%`;
  const from = `FROM users u WHERE ${WHERE[show]} AND (handle LIKE ?1 ESCAPE '\\' OR lower(json_extract(doc, '$.name')) LIKE ?1 ESCAPE '\\' OR EXISTS (SELECT 1 FROM aliases a WHERE a.user = u.id AND a.name LIKE ?1 ESCAPE '\\'))`;
  return {
    people: db().all<User>(`SELECT u.* ${from} ORDER BY created DESC, id DESC LIMIT ${PAGE} OFFSET ?2`, like, Math.max(0, Math.floor(page) || 0) * PAGE).map(person),
    found: db().get<{ n: number }>(`SELECT count(*) n ${from}`, like)!.n,
  };
}
export function totals() {
  const n = (sql: string, ...a: number[]) => db().get<{ n: number }>(sql, ...a)!.n;
  return {
    accounts: n("SELECT count(*) n FROM users"), week: n("SELECT count(*) n FROM users WHERE created > ?", Date.now() - 7 * 86_400_000),
    views: n("SELECT coalesce(sum(views),0) n FROM users"), stored: n("SELECT coalesce(sum(size),0) n FROM files"),
  };
}
export const log = () => db().all<Done>("SELECT * FROM admin_log ORDER BY at DESC, rowid DESC LIMIT 40");

export function verify(by: By, u: User, on: boolean) {
  may(by, u);
  if (!!u.verified === on) return;
  db().run("UPDATE users SET verified = ? WHERE id = ?", on ? 1 : 0, u.id);
  note(by, on ? "verified" : "took Verified from", u.handle);
}
export function setRole(by: By, u: User, role: Role, on: boolean) {
  if (by !== SERVER && (!by.owner || role === "owner")) throw new Oops(role === "owner" ? "Only the script on the server can change who the owner is." : "Only the owner can choose staff and developers.", 403);
  may(by, u);
  if (!!u[role] === on) return;
  if (on && u.suspended !== null) throw new Oops("That account is suspended. Lift that first.");
  db().run(`UPDATE users SET ${({ owner: "owner", staff: "staff", developer: "developer" } as const)[role]} = ? WHERE id = ?`, on ? 1 : 0, u.id);
  note(by, on ? `made ${role}` : `removed ${role} from`, u.handle);
}
export function dropBadge(by: By, u: User, id: string) {
  may(by, u);
  const doc = docOf(u), badge = doc.badges.custom.find((b) => b.id === id);
  if (!badge) throw new Oops("That badge is already gone.", 404);
  doc.badges.custom = doc.badges.custom.filter((b) => b.id !== id);
  db().run("UPDATE users SET doc = ?, updated = ? WHERE id = ?", JSON.stringify(doc), Date.now(), u.id);
  note(by, `removed the badge “${badge.name || "Badge"}” from`, u.handle);
}
export function suspend(by: By, u: User, reason: string | null) {
  mayFully(by, u);
  db().run("UPDATE users SET suspended = ? WHERE id = ?", reason?.trim().slice(0, 200) ?? null, u.id);
  if (reason !== null) db().run("DELETE FROM sessions WHERE user = ?", u.id);
  note(by, reason !== null ? "suspended" : "lifted the suspension of", u.handle);
}
export function erase(by: By, u: User) {
  mayFully(by, u);
  deleteUser(u);
  note(by, "deleted", u.handle);
}
export function find(name: string): User {
  const hit = findPage(name.trim().replace(/^@/, "").replace(/^.*\//, ""));
  if (!hit) throw new Oops(`Nobody has the name ${name}.`, 404);
  return hit.user;
}
export const again = (u: User) => userById(u.id)!;
export const describe = (u: User) => person(again(u));
