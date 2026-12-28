import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

process.env.ALRIGHTY_DATA = mkdtempSync(join(tmpdir(), "alrighty-"));
const s = await import("../src/server/store.ts");
const { totpAt } = await import("../src/server/crypto.ts");
const oops = (re: RegExp) => (e: Error) => e instanceof s.Oops && re.test(e.message);
const PNG = Buffer.from("89504e470d0a1a0a0000000d4948445200000001", "hex");
const who = (n: number) => ({ ip: "10.0.0." + n, agent: "Mozilla/5.0 (iPhone) Mobile" });

const { user: ann, code } = await s.signup("Ann", "correct horse");
const { user: bob } = await s.signup("bob", "battery staple");

test("names are unique, checked and case-blind", async () => {
  await assert.rejects(s.signup("ANN", "correct horse"), oops(/already/));
  await assert.rejects(s.signup("dash", "correct horse"), oops(/reserved/));
  await assert.rejects(s.signup("-x", "correct horse"), oops(/Start and end/));
  await assert.rejects(s.signup("cat", "short"), oops(/8 characters/));
});
test("sign in, sessions and revoking", async () => {
  await assert.rejects(s.login("ann", "nope nope"), oops(/don't match/));
  await assert.rejects(s.login("nobody", "nope nope"), oops(/don't match/));
  const { user } = await s.login("ANN", "correct horse");
  const a = s.openSession(user, "a"), b = s.openSession(user, "b");
  assert.equal(s.sessionUser(a)?.id, ann.id);
  const other = s.sessionsOf(user, a).find((x) => !x.current)!;
  s.revoke(bob, other.id);
  assert.ok(s.sessionUser(b), "one account can't end another's session");
  s.revoke(user, other.id);
  assert.equal(s.sessionUser(b), null);
});
test("two-step sign in and its one-use codes", async () => {
  const { secret } = s.startTotp(bob);
  assert.throws(() => s.enableTotp(bob, secret, "000000x"), oops(/isn't right/));
  const codes = s.enableTotp(bob, secret, totpAt(secret, Math.floor(Date.now() / 30000)));
  assert.equal((await s.login("bob", "battery staple")).needsCode, true);
  await assert.rejects(s.login("bob", "battery staple", "123"), oops(/isn't right/));
  assert.equal((await s.login("bob", "battery staple", codes[0])).needsCode, false);
  await assert.rejects(s.login("bob", "battery staple", codes[0]), oops(/isn't right/));
  s.disableTotp(bob);
});
test("the published TOTP example", () => assert.equal(totpAt("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 1), "287082"));
test("recovery sets a new password, a new code and ends sessions", async () => {
  const t = s.openSession(ann, "x");
  await assert.rejects(s.recover("ann", "aaaa-bbbb", "new password"), oops(/don't match/));
  const r = await s.recover("ann", code, "new password");
  assert.notEqual(r.code, code);
  assert.equal(s.sessionUser(t), null);
  await s.login("ann", "new password");
});
test("aliases point at one page and block sign-ups", () => {
  s.addAlias(ann, "annie");
  assert.deepEqual([s.findPage("annie")?.user.id, s.findPage("annie")?.alias], [ann.id, true]);
  assert.throws(() => s.addAlias(bob, "annie"), oops(/already/));
  assert.throws(() => s.rename(bob, "annie"), oops(/already/));
  for (const n of ["a1", "a2", "a3", "a4"]) s.addAlias(ann, n);
  assert.throws(() => s.addAlias(ann, "a5"), oops(/5 extra/));
  s.rename(ann, "annie");
  assert.equal(s.findPage("annie")?.alias, false);
  s.rename(s.userById(ann.id)!, "ann");
});
test("uploads are judged by content, not by name", () => {
  assert.throws(() => s.saveFile(ann, Buffer.from("<svg onload=alert(1)>aaaaaaa"), "a.png", "image"), oops(/won't work/));
  assert.throws(() => s.saveFile(ann, PNG, "a.mp3", "audio"), oops(/won't work/));
  assert.equal(s.saveFile(ann, PNG, "a.exe", "image").ext, "png");
});
test("a profile keeps only files that exist", () => {
  const f = s.saveFile(ann, PNG, "me.png", "image");
  const doc = s.saveDoc(ann, { name: "Ann", avatar: `/u/${f.id}.png`, banner: "/u/zzzzzzzzzz.png", links: [{ id: "one", platform: "github", value: "ann" }] });
  assert.deepEqual([doc.avatar, doc.banner], [`/u/${f.id}.png`, ""]);
});
test("one visit per person per day, and bots don't count", () => {
  assert.equal(s.hit(ann, { kind: "view", ref: "https://www.reddit.com/r/x", tz: "Europe/Warsaw", ...who(1) }), true);
  assert.equal(s.hit(ann, { kind: "view", ...who(1) }), false);
  assert.equal(s.hit(ann, { kind: "view", tz: "junk", country: "JP", ...who(2) }), true);
  assert.equal(s.hit(ann, { kind: "view", ip: "1", agent: "Googlebot" }), false);
  const fresh = s.userById(ann.id)!;
  assert.equal(s.hit(fresh, { kind: "click", key: "one", ...who(1) }), true);
  assert.equal(s.hit(fresh, { kind: "click", key: "made-up", ...who(1) }), false);
  const st = s.stats(fresh, 7);
  assert.deepEqual([st.views, st.clicks, st.days.length], [2, 1, 7]);
  assert.deepEqual(st.countries.map((c) => c.key).sort(), ["Japan", "Poland"]);
  assert.deepEqual(st.refs.map((c) => c.key).sort(), ["Direct", "reddit.com"]);
  assert.equal(s.leaderboard()[0].handle, "ann");
});
test("templates carry the look and never the person", () => {
  s.saveDoc(ann, { name: "Ann", location: "Oslo", bg: { color: "#ff0000" }, font: { family: "syne" }, links: [{ id: "one", platform: "github", value: "ann" }] });
  const a = s.userById(ann.id)!;
  const id = s.shareTemplate(a, "Red", ["Warm!", "red"], "public");
  const t = s.templateById(id)!;
  assert.deepEqual([t.doc.name, t.doc.location, t.doc.links.length, t.tags], ["", "", 0, ["warm", "red"]]);
  s.saveDoc(bob, { name: "Bob" });
  const doc = s.applyTemplate(s.userById(bob.id)!, id, ["background"]);
  assert.deepEqual([doc.name, doc.bg.color, doc.font.family], ["Bob", "#ff0000", "commissioner"]);
  s.applyTemplate(s.userById(bob.id)!, id, ["font"]);
  assert.equal(s.templateById(id)!.uses, 1, "counted once per person");
  assert.equal(s.templates("ann").length, 1);
  s.editTemplate(a, id, "Red", [], "private");
  assert.equal(s.templateById(id, bob), null);
  assert.throws(() => s.applyTemplate(bob, id, ["font"]), oops(/gone/));
});
test("pastes belong to whoever wrote them", () => {
  const p = s.savePaste(ann, null, "Hi", "text");
  assert.throws(() => s.savePaste(bob, p.id, "x", "y"), oops(/gone/));
  assert.equal(s.dropPaste(bob, p.id), 0);
});
test("deleting an account takes everything with it", () => {
  const id = s.filesOf(ann)[0]?.id;
  s.deleteUser(ann);
  assert.equal(s.findPage("ann"), null);
  assert.equal(s.findPage("a1"), null);
  if (id) assert.equal(s.fileById(id), undefined);
});
