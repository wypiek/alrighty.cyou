import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { picture } from "@/server/picture";
import { docOf, userByHandle } from "@/server/store";

const fonts = Promise.all([400, 700].map(async (weight) => ({
  name: "Commissioner", weight: weight as 400 | 700, data: await readFile(join(process.cwd(), "src/assets", `commissioner-${weight}.ttf`)),
})));
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 150; };

const far = (a: string, b: string) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) > 110;

/** The banner people see when a page is pasted somewhere, drawn from the page's own colours. */
export async function GET(_: Request, { params }: { params: Promise<{ handle: string }> }) {
  const user = userByHandle((await params).handle);
  if (!user) return new Response("Not found", { status: 404 });
  const d = docOf(user), custom = d.meta.image;
  const [own, avatar, back] = await Promise.all([picture(custom, 1200, 630), picture(d.avatar, 260, 260), picture(d.bg.media || d.banner, 1200, 630)]);
  const plain = own && !d.meta.overlay;
  const wall = own ?? back;
  const base = d.bg.gradient ? `linear-gradient(${d.bg.angle}deg, ${d.bg.color}, ${d.bg.color2})` : d.bg.color;
  const onDark = wall ? true : !light(d.bg.color);
  const ink = onDark ? "#ffffff" : "#10141a";
  // An accent that matches the background would vanish into it.
  const mark = wall || far(d.color.accent, d.bg.color) ? d.color.accent : ink;
  const name = d.name || user.handle, size = name.length > 22 ? 62 : name.length > 14 ? 80 : 104;
  const line = [d.occupation, d.location].filter(Boolean).join(", ") || d.bio.lines.find(Boolean)?.slice(0, 80);
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", backgroundColor: d.bg.color, ...(d.bg.gradient && { backgroundImage: base }), fontFamily: "Commissioner", color: ink }}>
        {wall && <img src={wall} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />}
        {wall && !plain && <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: "linear-gradient(90deg, rgba(8,11,18,.78), rgba(8,11,18,.18))" }} />}
        {!plain && (
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
              {avatar
                ? <img src={avatar} width={190} height={190} style={{ borderRadius: (d.layout.avatarRadius / 100) * 190 }} alt="" />
                : <div style={{ width: 190, height: 190, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: (d.layout.avatarRadius / 100) * 190, background: mark, color: light(mark) ? "#10141a" : "#fff", fontSize: 100, fontWeight: 700 }}>{[...name][0]?.toUpperCase()}</div>}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: size, fontWeight: 700, letterSpacing: -2, lineHeight: 1.08, maxWidth: 1050 }}>{name}</div>
              {line && <div style={{ display: "flex", fontSize: 34, opacity: 0.86, marginTop: 10, maxWidth: 1000 }}>{line}</div>}
              <div style={{ display: "flex", alignItems: "center", marginTop: 34, fontSize: 32, fontWeight: 700 }}>
                <div style={{ width: 44, height: 8, borderRadius: 4, background: mark, marginRight: 20 }} />alrighty.cyou/{user.handle}
              </div>
            </div>
          </div>
        )}
      </div>
    ),
    { width: 1200, height: 630, fonts: await fonts, headers: { "cache-control": "public, max-age=300, stale-while-revalidate=86400" } },
  );
}
