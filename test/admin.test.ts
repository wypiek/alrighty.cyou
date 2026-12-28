import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

process.env.ALRIGHTY_DATA = mkdtempSync(join(tmpdir(), "alrighty-"));
const s = await import("../src/server/store.ts");
const a = await import("../src/server/admin.ts");
const { openDb } = await import("../src/server/db.ts");
const oops = (re: RegExp) => (e: Error) => e instanceof s.Oops && re.test(e.message);
const { user: ann } = await s.signup("ann", "correct horse");
const { user: bob } = await s.signup("bob", "battery staple");
const now = (u: { id: number }) => s.userById(u.id)!;
const run = (...args: string[]) => execFileSync(process.execPath, ["--no-warnings", "scripts/admin.ts", ...args], { env: process.env, encoding: "utf8", stdio: "pipe" });

test("nobody starts with one, and saving a page can't get one", () => {
  s.saveDoc(bob, { ...s.docOf(bob), owner: 1, staff: 1, verified: 1, developer: 1 });
  assert.equal(a.isAdmin(now(bob)), false);
  assert.ok(!s.earnedBadges(now(bob)).some((b) => ["owner", "verified", "staff", "developer"].includes(b)));
  assert.throws(() => s.saveDoc(bob, { badges: { custom: [{ id: "x", name: "Verified" }] } }), oops(/only given out/));
});
test("the script gives and takes each badge", () => {
  assert.match(run("verify", "bob"), /bob: Verified/);
  assert.ok(s.earnedBadges(now(bob)).includes("verified"));
  assert.equal(a.isAdmin(now(bob)), false, "Verified is only a badge");
  assert.match(run("staff", "@ANN"), /ann: Staff\nCan open the admin panel/);
  assert.match(run("developer", "ann"), /Staff, Developer/);
  assert.match(run("unstaff", "ann"), /ann: Developer/);
  assert.equal(a.isAdmin(now(ann)), true);
  assert.match(run("list"), /ann: Developer\nbob: Verified|bob: Verified\nann: Developer/);
  assert.throws(() => run("verify", "nobody"), /Nobody has the name/);
  assert.throws(() => run("make-me-staff", "bob"));
  assert.throws(() => run("verify"));
  assert.match(run("undeveloper", "ann"), /no site badges/);
  assert.equal(a.isAdmin(now(ann)), false);
});
test("a new name isn't verified", () => {
  a.verify(now(ann), now(bob), true);
  s.rename(now(bob), "bobby");
  assert.equal(now(bob).verified, 0);
  s.rename(now(bob), "bob");
});
test("suspending takes everything offline and can be undone", async () => {
  const t = s.openSession(now(bob), "x"), key = s.newApiKey(now(bob)), paste = s.savePaste(now(bob), null, "t", "hello");
  const tpl = s.shareTemplate(now(bob), "Mine", [], "public");
  a.suspend(now(ann), now(bob), "Spam");
  assert.deepEqual([s.visible(now(bob)), s.sessionUser(t), s.userByKey(key), s.pasteById(paste.id), s.templateById(tpl)], [false, null, undefined, undefined, null]);
  await assert.rejects(s.login("bob", "battery staple"), oops(/suspended. Reason: Spam/));
  await assert.rejects(s.login("bob", "wrong wrong"), oops(/don't match/));
  await assert.rejects(s.signup("bob", "correct horse"), oops(/already/));
  assert.deepEqual(a.people("", "suspended").people.map((p) => p.handle), ["bob"]);
  a.suspend(now(ann), now(bob), null);
  await s.login("bob", "battery staple");
  assert.ok(s.pasteById(paste.id));
});
test("the owner is above staff and developers, and nobody is above the owner", async () => {
  const own = (await s.signup("boss", "correct horse")).user, dev = (await s.signup("devin", "correct horse")).user, own2 = (await s.signup("boss2", "correct horse")).user;
  assert.match(run("owner", "boss"), /boss: Owner\nCan open the admin panel/);
  a.setRole(a.SERVER, now(own2), "owner", true);
  a.setRole(a.SERVER, now(dev), "developer", true);
  a.setRole(a.SERVER, now(ann), "staff", true);
  s.saveDoc(now(own), { badges: { custom: [{ id: "k", name: "Tea" }] } });
  assert.ok(s.earnedBadges(now(own)).includes("owner"));
  for (const by of [ann, dev, own2]) {
    const before = JSON.stringify(now(own)), no = oops(/Only the owner/);
    assert.throws(() => a.verify(now(by), now(own), true), no);
    assert.throws(() => a.dropBadge(now(by), now(own), "k"), no);
    assert.throws(() => a.suspend(now(by), now(own), ""), no);
    assert.throws(() => a.suspend(now(by), now(own), null), no);
    assert.throws(() => a.erase(now(by), now(own)), no);
    for (const r of ["staff", "developer"] as const) assert.throws(() => a.setRole(now(by), now(own), r, true), no);
    assert.throws(() => a.setRole(now(by), now(by), "owner", !now(by).owner), oops(/Only the script/));
    assert.equal(JSON.stringify(now(own)), before);
  }
  // Staff and developers against each other, and themselves.
  for (const [by, to] of [[ann, dev], [dev, ann], [ann, ann]]) {
    assert.throws(() => a.suspend(now(by), now(to), ""), oops(/Only the owner/));
    assert.throws(() => a.erase(now(by), now(to)), oops(/Only the owner/));
    assert.throws(() => a.setRole(now(by), now(to), "developer", false), oops(/Only the owner/));
    assert.throws(() => a.setRole(now(by), now(bob), "staff", true), oops(/Only the owner/));
  }
  // The owner against them.
  a.setRole(now(own), now(bob), "staff", true);
  assert.equal(now(bob).staff, 1);
  a.setRole(now(own), now(bob), "staff", false);
  a.suspend(now(own), now(dev), "Holiday");
  assert.throws(() => a.suspend(now(ann), now(dev), null), oops(/Only the owner/), "staff can't undo what the owner did to a developer");
  a.suspend(now(own), now(dev), null);
  a.erase(now(own), now(dev));
  assert.equal(s.userByHandle("devin"), undefined);
  // And the owner's own account.
  a.verify(now(own), now(own), true);
  a.setRole(now(own), now(own), "developer", true);
  a.dropBadge(now(own), now(own), "k");
  assert.deepEqual([now(own).verified, now(own).developer, s.docOf(now(own)).badges.custom.length], [1, 1, 0]);
  assert.throws(() => a.setRole(now(own), now(own), "owner", false), oops(/Only the script/));
  a.suspend(now(own), now(own), "");
  await assert.rejects(s.login("boss", "correct horse"), oops(/suspended/));
  run("unsuspend", "boss");
  assert.equal(now(own).suspended, null);
  a.erase(now(own), now(own));
  assert.equal(s.userByHandle("boss"), undefined);
  assert.match(run("unowner", "boss2"), /no site badges/);
});
test("made badges can be found and removed", () => {
  s.saveDoc(now(bob), { name: "Bob_%", badges: { custom: [{ id: "x", name: "Vinyl" }, { id: "y", name: "Tea" }] } });
  assert.deepEqual(a.people("", "badges").people.map((p) => p.handle), ["bob"]);
  assert.equal(a.people("b_%").found, 1);
  assert.equal(a.people("_").found, 1, "signs are searched for as they are");
  a.dropBadge(now(ann), now(bob), "x");
  assert.deepEqual(s.docOf(now(bob)).badges.custom.map((b) => b.name), ["Tea"]);
  assert.throws(() => a.dropBadge(now(ann), now(bob), "x"), oops(/already gone/));
});
test("everything done is written down", () => {
  a.erase(now(ann), now(bob));
  assert.equal(s.userByHandle("bob"), undefined);
  assert.deepEqual({ ...a.log()[0], at: 0 }, { at: 0, by: "ann", what: "deleted", who: "bob" });
  assert.ok(a.log().some((l) => l.by === "the server" && l.what === "verified"));
});
test("a database from before this gets the new columns and keeps its people", () => {
  const path = join(mkdtempSync(join(tmpdir(), "alrighty-")), "old.db"), old = new DatabaseSync(path);
  old.exec("CREATE TABLE users (id INTEGER PRIMARY KEY, handle TEXT NOT NULL UNIQUE, password TEXT NOT NULL, recovery TEXT NOT NULL, created INTEGER NOT NULL, doc TEXT NOT NULL, updated INTEGER NOT NULL, views INTEGER NOT NULL DEFAULT 0, board INTEGER NOT NULL DEFAULT 1, totp TEXT, codes TEXT, api TEXT UNIQUE, embed TEXT NOT NULL DEFAULT '{}', staff INTEGER NOT NULL DEFAULT 0); INSERT INTO users (handle,password,recovery,created,doc,updated) VALUES ('old','','',1,'{}',1)");
  old.close();
  openDb(path);
  assert.deepEqual(openDb(path).get("SELECT handle, owner, verified, developer, suspended FROM users"), Object.assign(Object.create(null), { handle: "old", owner: 0, verified: 0, developer: 0, suspended: null }));
});
