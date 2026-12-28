import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

process.env.ALRIGHTY_DATA = mkdtempSync(join(tmpdir(), "alrighty-"));
const { indexed } = await import("../src/server/mp3.ts");
const s = await import("../src/server/store.ts");
const { db, DATA } = await import("../src/server/db.ts");

/** A stereo 44.1 kHz frame at a rate from the table: 1 is 32 kbps, 9 is 128, 14 is 320. */
const frame = (r: number, fill = 0x55) => { const kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][r], b = Buffer.alloc(Math.floor((144000 * kbps) / 44100), fill); b.set([0xff, 0xfb, r << 4, 0]); return b; };
const run = (n: number, r: number) => Array.from({ length: n }, () => frame(r));
const says = (b: Buffer, at = 0) => ({ word: b.toString("latin1", at + 36, at + 40), frames: b.readUInt32BE(at + 44), bytes: b.readUInt32BE(at + 48) });
const varied = Buffer.concat([...run(300, 14), ...run(700, 1)]);

test("a song with no index gets one, and its sound stays as it was", () => {
  const out = indexed(varied), size = out.length - varied.length;
  assert.deepEqual(says(out), { word: "Xing", frames: 1000, bytes: out.length });
  assert.ok(out.subarray(size).equals(varied));
  const table = [...out.subarray(52, 152)];
  assert.ok(table.every((v, i) => !i || v >= table[i - 1]) && table[30] > 200);
  assert.equal(indexed(out), out);
});
test("an index left over from before a trim is replaced", () => {
  const full = indexed(varied), cut = full.subarray(0, 200_000), out = indexed(cut);
  assert.ok(says(out).frames < 200 && says(out).frames > 180);
  assert.equal(out.length, cut.length);
});
test("tags in front, behind and between are stepped over", () => {
  const id3 = Buffer.concat([Buffer.from("ID3\x04\0\0\0\0\x01\0", "latin1"), Buffer.alloc(128, 0xff)]), end = Buffer.concat([Buffer.from("TAG"), Buffer.alloc(125, 32)]);
  const out = indexed(Buffer.concat([id3, varied, id3, varied, end]));
  assert.equal(says(out, id3.length).frames, 2000);
  assert.ok(out.subarray(0, id3.length).equals(id3) && out.subarray(-128).equals(end));
});
test("steady songs and things that aren't songs are left alone", () => {
  for (const b of [Buffer.concat(run(500, 9)), Buffer.from("ID3 but nothing else in it"), Buffer.alloc(5000, 0xff), Buffer.alloc(0)]) assert.equal(indexed(b), b);
});
test("uploads are put right, older ones when first played, hosted ones never", async () => {
  const { user } = await s.signup("dj", "correct horse"), on = (id: string) => readFileSync(join(DATA, "files", id));
  const a = s.saveFile(user, varied, "a.mp3", "audio");
  assert.equal(says(on(a.id)).frames, 1000);
  assert.equal(a.size, on(a.id).length);
  const h = s.saveFile(user, varied, "h.mp3", "host");
  s.tune(h);
  assert.ok(on(h.id).equals(varied));
  writeFileSync(join(DATA, "files", a.id), varied);
  db().run("UPDATE files SET tuned = 0 WHERE id = ?", a.id);
  s.tune(s.fileById(a.id)!);
  assert.equal(says(on(a.id)).frames, 1000);
  assert.equal(s.fileById(a.id)!.tuned, 1);
});
