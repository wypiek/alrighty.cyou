import { open, stat } from "node:fs/promises";
import { join } from "node:path";
import { DATA } from "@/server/db";
import { fileById, tune } from "@/server/store";

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = fileById((await params).name.split(".")[0]);
  if (file) tune(file);
  const path = file && join(DATA, "files", file.id);
  const info = path && (await stat(/* turbopackIgnore: true */ path).catch(() => null));
  if (!file || !path || !info) return new Response("Not found", { status: 404 });
  const tag = `"${file.id}-${info.size}"`; // an upload never changes under the same name
  const headers: Record<string, string> = {
    "content-type": file.mime,
    "cache-control": "public, max-age=31536000, immutable",
    "accept-ranges": "bytes",
    // Lets a browser join the parts of a song it has already fetched, rather than start it over.
    etag: tag,
    "last-modified": info.mtime.toUTCString(),
    // Uploads are only ever pictures, sound, video or fonts, and never run as a page.
    "content-security-policy": "default-src 'none'; sandbox",
    "x-content-type-options": "nosniff",
  };
  let start = 0, end = info.size - 1, status = 200;
  if (req.headers.get("if-none-match")?.includes(tag)) return new Response(null, { status: 304, headers });
  const same = req.headers.get("if-range") ?? tag;
  const range = (same === tag || same === headers["last-modified"]) && req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else start = Math.max(0, info.size - Number(range[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${info.size}` } });
    status = 206;
    headers["content-range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["content-length"] = String(end - start + 1);
  return new Response(await piece(path, start, end), { status, headers });
}

/** Part of a file, read as it's asked for. Browsers hang up partway through songs all the time, which Node's own stream adapter can throw on. */
async function piece(path: string, start: number, end: number) {
  const file = await open(/* turbopackIgnore: true */ path);
  let at = start;
  return new ReadableStream<Uint8Array>({
    async pull(out) {
      try {
        const { bytesRead, buffer } = await file.read(new Uint8Array(Math.min(65536, end - at + 1)), 0, undefined, at);
        at += bytesRead;
        if (bytesRead) out.enqueue(buffer.subarray(0, bytesRead));
        if (!bytesRead || at > end) {
          await file.close();
          out.close();
        }
      } catch (e) {
        await file.close().catch(() => {});
        out.error(e);
      }
    },
    cancel: () => file.close().catch(() => {}),
  });
}
