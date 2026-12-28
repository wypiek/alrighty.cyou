import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { DATA } from "./db.ts";
import { fileById } from "./store.ts";

/** An upload as a PNG or JPEG the banner renderer can read, or null. */
export async function picture(url: string, w: number, h: number, fit: "cover" | "contain" = "cover"): Promise<string | null> {
  const id = url.match(/^\/u\/([\w-]+)\./)?.[1];
  const f = id && fileById(id);
  if (!f || !f.mime.startsWith("image/") || f.mime === "image/x-icon") return null;
  try {
    const bytes = await sharp(await readFile(/* turbopackIgnore: true */ join(DATA, "files", f.id)), { limitInputPixels: 8e7 }).resize(w, h, { fit, background: "#0000" }).png().toBuffer();
    return "data:image/png;base64," + bytes.toString("base64");
  } catch {
    return null;
  }
}
