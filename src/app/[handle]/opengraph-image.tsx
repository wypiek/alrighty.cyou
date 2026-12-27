import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { visibleBlocks } from "@/lib/doc";
import { store } from "@/lib/server";
import { RADIUS, themeOf } from "@/lib/themes";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

const font = (subset: string) => readFile(join(process.cwd(), `node_modules/@fontsource/rubik/files/rubik-${subset}-700-normal.woff`));

// The renderer fetches emoji and scripts our font lacks from other servers. Emoji are dropped,
// and if anything else still can't be drawn the picture is made again with just the address.
const plain = (s: string) => s.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/gu, "").replace(/\s+/g, " ").trim();

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const page = store().publicPage((await params).handle);
  if (!page) return new Response("Not found", { status: 404 });
  const { doc, user } = page;
  const theme = themeOf(doc.theme);
  const links = visibleBlocks(doc, Date.now()).filter((b) => b.type === "link").slice(0, 4);
  const fonts = await Promise.all(["latin", "latin-ext", "cyrillic"].map(async (subset) => ({ name: `Rubik ${subset}`, data: await font(subset), weight: 700 as const })));
  const radius = Math.min(RADIUS[doc.shape], 36);
  const draw = (name: string, labels: string[]) => new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, padding: "0 72px", background: theme.desk, color: theme.ink, fontFamily: fonts.map((f) => f.name).join(", "), fontWeight: 700 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "block", lineClamp: 3, fontSize: 76, lineHeight: 1.05, letterSpacing: -2 }}>{name}</div>
          <div style={{ display: "flex", fontSize: 32, marginTop: 24 }}>{`alrighty.cyou/${user.handle}`}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 480, gap: 22 }}>
          {links.map((b, i) => {
            const key = b.bright ? theme.bright : theme.key;
            return (
              <div key={b.id} style={{ display: "flex", background: key.plate, borderRadius: radius, paddingBottom: 12 }}>
                <div style={{ display: "flex", width: 480, height: 84, alignItems: "center", justifyContent: "center", background: key.cap, color: key.text, borderRadius: radius, fontSize: 30, padding: "0 24px" }}>
                  {labels[i]}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
  const cut = (s: string) => (s.length > 26 ? `${s.slice(0, 25)}…` : s);
  const headers = { "Content-Type": contentType, "Cache-Control": "public, max-age=600" };
  try {
    const image = draw(plain(doc.name) || user.handle, links.map((b) => cut(plain(b.title))));
    return new Response(await image.arrayBuffer(), { headers });
  } catch {
    return new Response(await draw(user.handle, links.map(() => "")).arrayBuffer(), { headers });
  }
}
