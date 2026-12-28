import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export const DATA = resolve(/* turbopackIgnore: true */ process.env.ALRIGHTY_DATA ?? "data");

const SCHEMA = `
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, handle TEXT NOT NULL UNIQUE, password TEXT NOT NULL, recovery TEXT NOT NULL,
  created INTEGER NOT NULL, doc TEXT NOT NULL, updated INTEGER NOT NULL, views INTEGER NOT NULL DEFAULT 0,
  board INTEGER NOT NULL DEFAULT 1, totp TEXT, codes TEXT, api TEXT UNIQUE,
  embed TEXT NOT NULL DEFAULT '{}', staff INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0, developer INTEGER NOT NULL DEFAULT 0, suspended TEXT,
  owner INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS users_views ON users (board, views DESC);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  created INTEGER NOT NULL, seen INTEGER NOT NULL, agent TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS aliases (name TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, ext TEXT NOT NULL, mime TEXT NOT NULL,
  size INTEGER NOT NULL, name TEXT NOT NULL, folder TEXT NOT NULL DEFAULT '', hosted INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL, views INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS files_user ON files (user, created DESC);
CREATE TABLE IF NOT EXISTS pastes (
  id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, title TEXT NOT NULL, body TEXT NOT NULL,
  created INTEGER NOT NULL, updated INTEGER NOT NULL, views INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, name TEXT NOT NULL, tags TEXT NOT NULL,
  visibility TEXT NOT NULL, doc TEXT NOT NULL, created INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS template_uses (
  user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, template TEXT NOT NULL REFERENCES templates ON DELETE CASCADE,
  at INTEGER NOT NULL, PRIMARY KEY (user, template)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS hits (
  user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, day TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL,
  n INTEGER NOT NULL, PRIMARY KEY (user, day, kind, key)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS seen (day TEXT NOT NULL, mark TEXT NOT NULL, PRIMARY KEY (day, mark)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_log (at INTEGER NOT NULL, by TEXT NOT NULL, what TEXT NOT NULL, who TEXT NOT NULL);
`;
/** Columns that came after the first release, for databases made before them. */
const LATER: [string, string][] = [
  ["users", "verified INTEGER NOT NULL DEFAULT 0"], ["users", "developer INTEGER NOT NULL DEFAULT 0"], ["users", "suspended TEXT"], ["users", "owner INTEGER NOT NULL DEFAULT 0"],
  ["files", "tuned INTEGER NOT NULL DEFAULT 0"], // its length has been checked
];

export type Db = ReturnType<typeof openDb>;

export function openDb(path: string) {
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  const have = new Set(["users", "files"].flatMap((t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => `${t}.${c.name}`)));
  for (const [table, column] of LATER) if (!have.has(`${table}.${column.split(" ")[0]}`)) try { db.exec(`ALTER TABLE ${table} ADD COLUMN ${column}`); } catch (e) {
    // Another process got there between looking and adding.
    if (!/duplicate column/.test(String(e))) throw e;
  }
  const cache = new Map<string, ReturnType<DatabaseSync["prepare"]>>();
  const st = (sql: string) => {
    let s = cache.get(sql);
    if (!s) cache.set(sql, (s = db.prepare(sql)));
    return s;
  };
  return {
    get: <T>(sql: string, ...a: SQLInputValue[]) => st(sql).get(...a) as T | undefined,
    // Rows arrive without a prototype, which React refuses to pass to the browser.
    all: <T>(sql: string, ...a: SQLInputValue[]) => st(sql).all(...a).map((r) => ({ ...r })) as T[],
    run: (sql: string, ...a: SQLInputValue[]) => Number(st(sql).run(...a).changes),
    tx: <T>(fn: () => T): T => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const out = fn();
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

const held = globalThis as { __alrightyDb?: Db };
export function db(): Db {
  if (!held.__alrightyDb) {
    mkdirSync(join(DATA, "files"), { recursive: true });
    held.__alrightyDb = openDb(join(DATA, "alrighty.db"));
  }
  return held.__alrightyDb;
}
