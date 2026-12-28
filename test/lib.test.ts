import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyDoc, parseDoc } from "../src/lib/doc.ts";
import { linkUrl, safeUrl } from "../src/lib/platforms.ts";
import { discordCard, og } from "../src/server/live.ts";
import { sniff } from "../src/server/media.ts";

test("any input parses to a full profile", () => {
  for (const junk of [null, 4, "x", [], { links: 3, bg: "red", card: { opacity: "loud", radius: 9000 }, widgets: [null, { type: "nope" }], badges: { colors: 5 } }]) {
    const d = parseDoc(junk);
    assert.equal(d.layout.kind, "bare");
    assert.deepEqual(parseDoc(JSON.parse(JSON.stringify(d))), d, "parsing twice changes nothing");
  }
  assert.equal(emptyDoc("Ann").name, "Ann");
});
test("assets can only be our own uploads", () => {
  for (const bad of ["https://evil.example/x.png", "/u/../../etc/passwd", "javascript:alert(1)", "/u/a.png\") ; }"]) assert.equal(parseDoc({ avatar: bad }).avatar, "");
  assert.equal(parseDoc({ avatar: "/u/abc.png" }).avatar, "/u/abc.png");
});
test("links never leave http and mail", () => {
  for (const bad of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "data:text/html,x", "vbscript:x", "file:///etc"]) {
    assert.equal(safeUrl(bad), "");
    assert.equal(linkUrl({ platform: "website", value: bad }), "");
    assert.doesNotMatch(linkUrl({ platform: "github", value: bad }), /^(?!https:\/\/github\.com\/)/);
  }
  assert.equal(linkUrl({ platform: "tiktok", value: "@ann" }), "https://tiktok.com/@ann");
  assert.equal(linkUrl({ platform: "github", value: "https://github.com/ann" }), "https://github.com/ann");
  assert.equal(linkUrl({ platform: "website", value: "example.com" }), "https://example.com/");
  assert.equal(linkUrl({ platform: "email", value: "a@b.co" }), "mailto:a@b.co");
  assert.equal(linkUrl({ platform: "bitcoin", value: "bc1" }), "");
});
test("file types are read from their bytes", () => {
  const b = (s: string) => Buffer.from(s.padEnd(16, "\0"), "latin1");
  assert.equal(sniff(b("GIF89a"))?.ext, "gif");
  assert.equal(sniff(b("\0\0\0\x20ftypisom"))?.kind, "video");
  assert.equal(sniff(b("ID3"))?.kind, "audio");
  assert.equal(sniff(b("wOF2"))?.kind, "font");
  assert.equal(sniff(b("<!doctype html>")), null);
});
test("widget data is read into one shape", () => {
  const c = discordCard({ discord_status: "dnd", listening_to_spotify: true, spotify: { song: "A song", artist: "Someone", album_art_url: "https://i.scdn.co/x" }, activities: [{ type: 4, name: "Custom", state: "hi" }], discord_user: { id: "123456789012345678", username: "ann", avatar: "a_1" } });
  assert.deepEqual([c.title, c.state, c.sub, c.note], ["ann", "busy", "Listening to A song", "Someone"]);
  assert.match(c.image!, /\.gif/);
  assert.equal(og('<meta property="og:title" content="A &amp; B">', "og:title"), "A & B");
});
