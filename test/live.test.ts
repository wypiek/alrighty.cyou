import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { live } from "../src/server/live.ts";

test("a widget keeps its last good card when the service stops answering", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  let up = true, asked = 0;
  mock.method(globalThis, "fetch", async () => (asked++, up ? Response.json({ login: "octocat", public_repos: 8, followers: 3 }) : new Response("no", { status: 403 })));
  assert.equal((await live("github", "octocat"))?.title, "octocat");
  await live("github", "octocat");
  assert.equal(asked, 1);
  up = false;
  mock.timers.tick(1801_000);
  assert.equal((await live("github", "octocat"))?.title, "octocat");
  await live("github", "octocat");
  assert.equal(asked, 2);
  mock.timers.tick(61_000);
  up = true;
  await live("github", "octocat");
  assert.equal(asked, 3);
  assert.equal(await live("github", "../etc"), null);
  mock.timers.reset();
});
