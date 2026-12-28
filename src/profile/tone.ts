import type { Doc } from "@/lib/doc";

type RGB = [number, number, number];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => v + (b[i] - v) * t) as RGB;
/** True when white lettering reads better than dark on this colour. */
export const wantsWhite = (c: string | RGB, below = 0.18) => {
  const [r, g, b] = (typeof c === "string" ? rgb(c) : c).map((v) => (v / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b <= below;
};

/** The colour at the middle of the bottom edge, where the page's small print sits. `media` is what a picture or video shows there. */
export function floor(bg: Doc["bg"], media?: RGB | null): RGB {
  let c = rgb(bg.color);
  if (bg.gradient) {
    const a = (bg.angle * Math.PI) / 180, s = Math.abs(Math.sin(a)), k = Math.cos(a);
    c = mix(c, rgb(bg.color2), 0.5 - k / (2 * (s + Math.abs(k))));
  }
  if (media) c = media;
  c = mix(c, [0, 0, 0], bg.dim / 100);
  // These cover the whole page rather than drifting over it.
  return ["aurora", "plasma", "dither"].includes(bg.effect) ? mix(c, rgb(bg.effectColor), 0.3) : c;
}

/** The average colour along the bottom of a loaded picture or video, or null if it can't be read. */
export function bottomOf(el: HTMLImageElement | HTMLVideoElement): RGB | null {
  const w = el instanceof HTMLVideoElement ? el.videoWidth : el.naturalWidth, h = el instanceof HTMLVideoElement ? el.videoHeight : el.naturalHeight;
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
  if (!w || !h || !x) return null;
  c.width = c.height = 8;
  try {
    x.drawImage(el, w * 0.3, h * 0.88, w * 0.4, h * 0.12, 0, 0, 8, 8);
    const d = x.getImageData(0, 0, 8, 8).data, sum: RGB = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) { n++; for (let k = 0; k < 3; k++) sum[k] += d[i + k]; }
    return n > 16 ? (sum.map((v) => v / n) as RGB) : null;
  } catch { return null; }
}
