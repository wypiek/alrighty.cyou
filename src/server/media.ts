export type Kind = "image" | "icon" | "video" | "audio" | "font";
export type Slot = "background" | "image" | "audio" | "cursor" | "font" | "favicon" | "host";
const MB = 1048576;
export const LIMITS: Record<Slot, { max: number; kinds: Kind[]; say: string }> = {
  background: { max: 100 * MB, kinds: ["image", "video"], say: "a PNG, JPG, GIF, WebP, AVIF, MP4 or WebM" },
  image: { max: 10 * MB, kinds: ["image"], say: "a PNG, JPG, GIF, WebP or AVIF" },
  audio: { max: 20 * MB, kinds: ["audio"], say: "an MP3, M4A, AAC, OGG, FLAC or WAV" },
  cursor: { max: 5 * MB, kinds: ["image", "icon"], say: "a CUR, PNG, GIF or WebP" },
  font: { max: 5 * MB, kinds: ["font"], say: "a TTF, OTF, WOFF or WOFF2" },
  favicon: { max: 2 * MB, kinds: ["image", "icon"], say: "an ICO, PNG, GIF or WebP" },
  host: { max: 100 * MB, kinds: ["image", "video", "audio"], say: "an image, video or audio file" },
};

type Found = { kind: Kind; ext: string; mime: string };
const f = (kind: Kind, ext: string, mime: string): Found => ({ kind, ext, mime });

/** What a file really is, going by its first bytes and never by its name. */
export function sniff(b: Buffer): Found | null {
  if (b.length < 12) return null;
  const s = (a: number, z: number) => b.toString("latin1", a, z);
  const n = b.readUInt32BE(0);
  if (n === 0x89504e47) return f("image", "png", "image/png");
  if (n >>> 8 === 0xffd8ff) return f("image", "jpg", "image/jpeg");
  if (s(0, 4) === "GIF8") return f("image", "gif", "image/gif");
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") return f("image", "webp", "image/webp");
  if (s(0, 4) === "RIFF" && s(8, 12) === "WAVE") return f("audio", "wav", "audio/wav");
  if (s(4, 8) === "ftyp") {
    const brand = s(8, 12);
    if (/^avi[fs]/.test(brand)) return f("image", "avif", "image/avif");
    if (/^M4[AB]/.test(brand)) return f("audio", "m4a", "audio/mp4");
    return f("video", "mp4", "video/mp4");
  }
  if (n === 0x1a45dfa3) return f("video", "webm", "video/webm");
  if (s(0, 3) === "ID3") return f("audio", "mp3", "audio/mpeg");
  if (s(0, 4) === "OggS") return f("audio", "ogg", "audio/ogg");
  if (s(0, 4) === "fLaC") return f("audio", "flac", "audio/flac");
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return f("audio", "aac", "audio/aac");
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 6) !== 0) return f("audio", "mp3", "audio/mpeg");
  if (n === 0x00000100) return f("icon", "ico", "image/x-icon");
  if (n === 0x00000200) return f("icon", "cur", "image/x-icon");
  if (n === 0x00010000 || s(0, 4) === "true") return f("font", "ttf", "font/ttf");
  if (s(0, 4) === "OTTO") return f("font", "otf", "font/otf");
  if (s(0, 4) === "wOFF") return f("font", "woff", "font/woff");
  if (s(0, 4) === "wOF2") return f("font", "woff2", "font/woff2");
  return null;
}
