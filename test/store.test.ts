import assert from "node:assert/strict";
import { test } from "node:test";
import { Store } from "../src/lib/store.ts";

const T0 = Date.parse("2026-01-10T12:00:00Z");
function setup() {
  const clock = { now: T0 };
  return { clock, store: new Store(":memory:", () => clock.now) };
}
const link = { id: "shop", type: "link", title: "Shop", url: "https://example.com" };

test("sign up, sign in, and sessions that expire", async () => {
  const { store, clock } = setup();
  const { user } = await store.signup("Marta", "correct horse");
  await assert.rejects(store.signup("marta", "another pass"), { field: "handle" });
  await assert.rejects(store.login("marta", "wrong"), { field: "password" });
  await assert.rejects(store.login("nobody", "wrong"), { field: "password" });
  assert.deepEqual(await store.login("@Marta", "correct horse"), user);
  const { token, expires } = store.openSession(user);
  assert.deepEqual(store.userFor(token), user);
  assert.equal(store.userFor("junk"), null);
  clock.now = expires + 1;
  assert.equal(store.userFor(token), null);
});

test("two signups racing for one handle: one wins", async () => {
  const { store } = setup();
  const done = await Promise.allSettled([store.signup("same", "password1"), store.signup("same", "password2")]);
  assert.deepEqual(done.map((d) => d.status).sort(), ["fulfilled", "rejected"]);
});

test("a recovery code works once and signs out other devices", async () => {
  const { store } = setup();
  const { user, recovery } = await store.signup("marta", "correct horse");
  const { token } = store.openSession(user);
  await assert.rejects(store.recover("marta", "nope", "new password"), { field: "code" });
  await store.recover("marta", recovery.toUpperCase().replaceAll("-", " "), "new password");
  assert.equal(store.userFor(token), null);
  await store.login("marta", "new password");
  await assert.rejects(store.recover("marta", recovery, "third password"), { field: "code" });
});

test("a stale save never overwrites a newer one", async () => {
  const { store } = setup();
  const { user } = await store.signup("marta", "correct horse");
  assert.equal(store.savePage(user.id, { name: "First", blocks: [] }, 1)!.version, 2);
  assert.equal(store.savePage(user.id, { name: "Stale", blocks: [] }, 1), null);
  assert.equal(store.page(user.id).doc.name, "First");
});

test("unpublished pages are not served or counted", async () => {
  const { store } = setup();
  const { user } = await store.signup("marta", "correct horse");
  store.savePage(user.id, { published: false, blocks: [] }, 1);
  assert.equal(store.publicPage("marta"), null);
  store.hit("marta", "view", "");
  assert.equal(store.stats(user.id).days.at(-1)!.views, 0);
});

test("stats add up by day, link and referrer", async () => {
  const { store, clock } = setup();
  const { user } = await store.signup("marta", "correct horse");
  store.savePage(user.id, { blocks: [link] }, 1);
  store.hit("marta", "view", "https://www.instagram.com/x");
  store.hit("marta", "click", "shop");
  store.hit("marta", "click", "made-up");
  clock.now += 86_400_000;
  store.hit("marta", "view", "not a url");
  const s = store.stats(user.id);
  assert.equal(s.days.length, 30);
  assert.deepEqual(s.days.slice(-2).map((d) => [d.views, d.clicks]), [[1, 1], [1, 0]]);
  assert.deepEqual(s.links, { shop: 1 });
  assert.deepEqual(s.referrers, [{ host: "instagram.com", n: 1 }]);
});

test("avatars are checked by content, not by name", async () => {
  const { store } = setup();
  const { user } = await store.signup("marta", "correct horse");
  assert.throws(() => store.setAvatar(user.id, Buffer.from("<svg onload=alert(1)>")), { field: "avatar" });
  assert.ok(store.setAvatar(user.id, Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])));
  assert.equal(store.avatar("marta")!.type, "image/jpeg");
});

test("deleting an account removes everything", async () => {
  const { store } = setup();
  const { user } = await store.signup("marta", "correct horse");
  const { token } = store.openSession(user);
  await assert.rejects(store.deleteAccount(user, "wrong"));
  await store.deleteAccount(user, "correct horse");
  assert.equal(store.publicPage("marta"), null);
  assert.equal(store.userFor(token), null);
  assert.equal(store.isTaken("marta"), false);
});
