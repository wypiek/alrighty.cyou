// An MP3 is a run of short frames and nothing says how many. Encoders are meant to put an index first,
// but converters often leave it out, and trimming a song leaves the old one behind. Browsers then guess
// the length, and the end time is wrong. This counts the frames and writes the index they should have had.

const RATE1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], RATE2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const HZ = [44100, 48000, 32000];

type Head = { size: number; one: boolean; hz: number; mono: boolean; rate: number };
/** The header of a layer 3 frame, or null if there isn't one here. */
function head(b: Buffer, at: number): Head | null {
  if (at + 4 > b.length || b[at] !== 0xff || (b[at + 1] & 0xe6) !== 0xe2) return null;
  const v = (b[at + 1] >> 3) & 3, rate = b[at + 2] >> 4, hz = (b[at + 2] >> 2) & 3;
  if (v === 1 || rate === 0 || rate === 15 || hz === 3) return null;
  const one = v === 3, real = HZ[hz] >> (v === 0 ? 2 : one ? 0 : 1), kbps = (one ? RATE1 : RATE2)[rate];
  return { size: Math.floor(((one ? 144000 : 72000) * kbps) / real) + ((b[at + 2] >> 1) & 1), one, hz: real, mono: b[at + 3] >> 6 === 3, rate: kbps };
}
const alike = (a: Head, b: Head | null) => !!b && a.one === b.one && a.hz === b.hz;
/** The next place, from `at` on, where one frame is followed by another. */
function next(b: Buffer, at: number, like?: Head): number {
  for (let i = at; (i = b.indexOf(0xff, i)) >= 0; i++) {
    const h = head(b, i);
    if (h && (!like || alike(like, h)) && alike(h, head(b, i + h.size))) return i;
  }
  return -1;
}
/** How long a tag at this spot is: ID3 at the front or in the middle, where songs were joined. */
const tag = (b: Buffer, at: number) => (b.toString("latin1", at, at + 3) === "ID3" && at + 10 <= b.length ? 10 + ((b[at + 6] & 127) << 21 | (b[at + 7] & 127) << 14 | (b[at + 8] & 127) << 7 | (b[at + 9] & 127)) + (b[at + 5] & 16 ? 10 : 0) : 0);

/** The same song with a right index at the front. The sound isn't touched, and a file that's fine comes back as it was. */
export function indexed(b: Buffer): Buffer {
  const first = next(b, tag(b, 0));
  if (first < 0) return b;
  const h = head(b, first)!, side = 4 + (h.one ? (h.mono ? 17 : 32) : h.mono ? 9 : 17);
  // An index is a frame of its own, with one of these names where the sound would begin.
  const word = (at: number) => b.toString("latin1", at, at + 4);
  const xing = /Xing|Info/.test(word(first + side)), vbri = word(first + 36) === "VBRI";
  const said = vbri ? b.readUInt32BE(first + 50) : xing && b.readUInt32BE(first + side + 4) & 1 ? b.readUInt32BE(first + side + 8) : 0;
  const start = xing || vbri ? first + h.size : first;

  const at: number[] = [];
  let i = start, end = start, varies = false;
  while (i >= 0 && i < b.length) {
    const f = head(b, i);
    if (f && alike(h, f) && i + f.size <= b.length) {
      at.push(i);
      varies ||= f.rate !== h.rate;
      i = end = i + f.size;
    } else {
      const skip = tag(b, i);
      i = next(b, i + (skip || 1), h);
    }
  }
  if (at.length < 20) return b;
  const each = (h.one ? 1152 : 576) / h.hz, guess = said || (varies ? 0 : ((b.length - start) * 8) / (h.rate * 1000) / each);
  if (Math.abs(guess - at.length) * each < 0.5) return b;

  // The smallest frame of the same sort with room for the index.
  const box = Buffer.from(b.subarray(first, first + 4));
  box[1] |= 1; // no checksum
  let size = 0;
  for (let r = 1; r < 15 && size < side + 120; r++) {
    box[2] = (r << 4) | (box[2] & 12);
    size = head(box, 0)!.size;
  }
  const frame = Buffer.alloc(size), total = size + end - start;
  box.copy(frame);
  frame.write("Xing", side, "latin1");
  frame.writeUInt32BE(7, side + 4); // frames, bytes and a table of where each hundredth begins
  frame.writeUInt32BE(at.length, side + 8);
  frame.writeUInt32BE(total, side + 12);
  for (let n = 0; n < 100; n++) frame[side + 16 + n] = Math.min(255, Math.floor(((size + at[Math.floor((n * at.length) / 100)] - start) / total) * 256));
  return Buffer.concat([b.subarray(0, first), frame, b.subarray(start)]);
}
