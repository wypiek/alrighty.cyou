import assert from "node:assert/strict";
import { test } from "node:test";
import { claims, claimsHandle, SITE_BADGES } from "../src/lib/claims.ts";
import { forgery, handleProblem, parseDoc } from "../src/lib/doc.ts";

const FAKE = [
  "Verified", "VERIFIED ✓", "verified user", "Unverified", "ver1fied", "Verlfied", "V E R I F I E D", "v.e.r.i.f.i.e.d", "Vеrіfіеd", "ᴠᴇʀɪꜰɪᴇᴅ", "𝓥𝓮𝓻𝓲𝓯𝓲𝓮𝓭", "Ⓥⓔⓡⓘⓕⓘⓔⓓ", "🅥🅔🅡🅘🅕🅘🅔🅓",
  "Ｖｅｒｉｆｉｅｄ", "ver\u200bified", "ver\u200dified", "V\u0336e\u0336r\u0336i\u0336f\u0336ied", "Verrified", "Verfied", "Vérifié", "Verificado", "Zweryfikowany", "✔", "✅", "☑️ real",
  "Staff", "STAFF!", "Staff 1", "5taff", "$taff", "sta\u200dff", "s t a f f", "Site staff", "sitestaff", "Admin", "@dmin", "Administrator", "Mod", "Moderator", "Official", "Owner", "0wner", "The Owner", "Site owner", "Real owner", "O w n e r", "Właściciel", "Co-Owner", "Founder", "CEO", "Alrighty team", "4lrighty",
  "Developer", "Site Developer", "dev", "Dev!", "D3v", "Lead Dev", "devel0per", "Dеv", "Разработчик", "Верифицирован",
];
const FINE = ["", "Star", "Cat owner", "Shop owner", "Homeowner", "Badminton", "Devon", "Devil", "Modern", "Mood", "Very funny", "Very fit", "Best affair", "Stafford", "Over it", "Artist", "100%", "Vinyl", "Diver", "Team player", "Night owl", "Świeży", "猫", "1st", "Admiral", "Model"];

test("badge names can't claim to come from the site", () => {
  for (const n of FAKE) assert.equal(claims(n), true, n);
  for (const n of FINE) assert.equal(claims(n), false, n);
});
test("a page can't carry one either, whichever way it got there", () => {
  const made = (b: object) => parseDoc({ badges: { custom: [{ id: "a", name: "Fine", icon: "moon", ...b }] } }).badges.custom[0];
  assert.deepEqual([made({}).name, made({}).icon], ["Fine", "moon"]);
  for (const n of FAKE) assert.equal(made({ name: n }).name, "", n);
  for (const icon of ["verified", "staff", "developer", "check", "code", "early", "constructor"]) assert.equal(made({ icon }).icon, "star", icon);
  for (const id of SITE_BADGES) assert.notEqual(made({ id }).id, id);
  assert.equal(made({ id: "mine" }).id, "mine");
  assert.equal(made({ name: "\u202edeifireV" }).name, "deifireV");
  assert.equal(parseDoc({ name: "Marlow ✓" }).name, "Marlow");
  assert.match(forgery({ badges: { custom: [{ name: "Verified" }] } })!, /only given out by the site/);
  assert.match(forgery({ name: "Marlow ✅" })!, /tick/);
  for (const ok of [null, 3, {}, { badges: { custom: "x" } }, { badges: { custom: [null] } }, { name: "Marlow", badges: { custom: [{ name: "Star" }] } }]) assert.equal(forgery(ok), null);
});
test("addresses can't either, but people can be john.dev", () => {
  for (const h of ["verified", "marlow.verified", "ver1fied", "staff", "staff.marlow", "admin-1", "alrightystaff", "4lrighty", "developer", "owner", "site.owner"]) assert.ok(claimsHandle(h) && handleProblem(h), h);
  for (const h of ["john.dev", "cat.owner", "devon", "badminton", "marlow", "gamedeveloper", "stafford"]) assert.equal(handleProblem(h), null, h);
});
