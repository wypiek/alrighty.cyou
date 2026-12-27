import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyDoc, Invalid, parseDoc, parseHandle, parseUrl, vcard, visibleBlocks } from "../src/lib/doc.ts";

const link = (over = {}) => ({ id: "abcd", type: "link", title: "Shop", url: "example.com", ...over });

test("handles are normalised and checked", () => {
  assert.equal(parseHandle(" @Marta-K "), "marta-k");
  for (const bad of ["ab", "a".repeat(31), "-abc", "a--b", "zażółć", "login", "a/b", null]) assert.throws(() => parseHandle(bad), Invalid);
});

test("links accept what people type", () => {
  assert.equal(parseUrl("example.com"), "https://example.com/");
  assert.equal(parseUrl("example.com:8080/x"), "https://example.com:8080/x");
  assert.equal(parseUrl("me@example.com"), "mailto:me@example.com");
  assert.equal(parseUrl("+48 600 100 200"), "tel:+48600100200");
});

test("links refuse anything that could run or mislead", () => {
  for (const bad of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "data:text/html,x", "https://bank.com@evil.com", "nope", ""])
    assert.throws(() => parseUrl(bad), Invalid, bad);
});

test("a page is rebuilt from known fields", () => {
  const doc = parseDoc({ ...emptyDoc("x"), extra: 1, blocks: [link({ title: "", evil: 1 })] });
  assert.ok(!("extra" in doc) && !("evil" in doc.blocks[0]));
  assert.equal((doc.blocks[0] as any).title, "example.com");
  assert.throws(() => parseDoc({ blocks: [link(), link()] }), Invalid);
  assert.throws(() => parseDoc({ blocks: [link({ from: 5, until: 5 })] }), { field: "abcd.until" });
  assert.equal(parseDoc({ name: "a\u202eb", blocks: [] }).name, "ab");
});

test("scheduled and hidden links stay private", () => {
  const { blocks } = parseDoc({ blocks: [link({ id: "soon", from: 100 }), link({ id: "gone", until: 50 }), link({ id: "hide", hidden: true }), link({ id: "live", from: 50, until: 51 })] });
  assert.deepEqual(visibleBlocks({ ...emptyDoc("x"), blocks }, 50).map((b) => b.id), ["live"]);
});

test("contact cards escape their fields", () => {
  const card = vcard({ ...emptyDoc("x"), name: "A; B", bio: "one\nEND:VCARD" }, "https://alrighty.cyou/x");
  assert.match(card, /FN:A\\; B\r\n/);
  assert.equal(card.match(/^END:VCARD/gm)!.length, 1);
});
