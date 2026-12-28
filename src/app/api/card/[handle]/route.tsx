import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { hasFace } from "@/lib/doc";
import { platform } from "@/lib/platforms";
import { picture } from "@/server/picture";
import { docOf, userByHandle, visible } from "@/server/store";

const fonts = Promise.all(["latin", "latin-ext", "cyrillic"].map(async (set) => ({ name: `Rubik ${set}`, weight: 700 as const, data: await readFile(join(process.cwd(), "src/assets", `rubik-${set}-700-normal.woff`)) })));
// The renderer would fetch emoji from another server, so they're left out.
const plainText = (s: string) => s.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/gu, "").replace(/\s+/g, " ").trim();
const cut = (s: string) => (s.length > 24 ? `${s.slice(0, 23)}…` : s);
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 140; };

const far = (a: string, b: string) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) > 110;

const shade = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6).toString(16).padStart(2, "0")).join("")}`;

/** The banner people see when a page is pasted somewhere, drawn from the page's own colours. */
export async function GET(_: Request, { params }: { params: Promise<{ handle: string }> }) {
  const user = userByHandle((await params).handle);
  if (!visible(user)) return new Response("Not found", { status: 404 });
  const d = docOf(user), custom = d.meta.image;
  const [own, avatar, back] = await Promise.all([picture(custom, 1200, 630), picture(d.avatar, 260, 260), picture(d.bg.media || d.banner, 1200, 630)]);
  const plain = own && !d.meta.overlay;
  const wall = own ?? back;
  const base = d.bg.gradient ? `linear-gradient(${d.bg.angle}deg, ${d.bg.color}, ${d.bg.color2})` : d.bg.color;
  const auto = wall || !light(d.bg.color) ? "#ffffff" : "#14241b";
  const ink = !wall && far(d.color.text, d.bg.color) ? d.color.text : auto;
  // An accent that matches the background would vanish into it.
  const mark = wall || far(d.color.accent, d.bg.color) ? d.color.accent : ink;
  const name = plainText(d.name) || user.handle, size = name.length > 22 ? 58 : name.length > 12 ? 70 : 88;
  const line = plainText([d.occupation, d.location].filter(Boolean).join(", ") || d.bio.lines.find(Boolean)?.slice(0, 80) || "");
  const keys = d.links.filter((l) => !l.hidden && l.value.trim()).sort((a, b) => +b.button - +a.button).slice(0, 4);
  const raised = hasFace(d.layout.button), round = Math.min(d.layout.buttonRadius * 1.4, 40), corner = (d.layout.avatarRadius / 100) * 150;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", backgroundColor: d.bg.color, ...(d.bg.gradient && { backgroundImage: base }), fontFamily: "Rubik latin, Rubik latin-ext, Rubik cyrillic", fontWeight: 700, color: ink }}>
        {wall && <img src={wall} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />}
        {wall && !plain && <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: "linear-gradient(90deg, rgba(8,14,11,.8), rgba(8,14,11,.3))" }} />}
        {!plain && (
          <div style={{ display: "flex", alignItems: "center", gap: 60, padding: "0 72px", width: "100%" }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              {avatar
                ? <img src={avatar} width={150} height={150} style={{ borderRadius: corner, marginBottom: 30 }} alt="" />
                : <div style={{ width: 72, height: 12, borderRadius: 6, marginBottom: 30, background: mark }} />}
              <div style={{ display: "block", lineClamp: 2, fontSize: size, letterSpacing: -2, lineHeight: 1.06 }}>{name}</div>
              {line && <div style={{ display: "block", lineClamp: 2, fontSize: 30, marginTop: 14 }}>{line}</div>}
              <div style={{ display: "flex", marginTop: 26, fontSize: 30 }}>{`alrighty.cyou/${user.handle}`}</div>
            </div>
            {keys.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", width: 460, gap: 22 }}>
                {keys.map((l) => {
                  const cap = l.bright ? d.color.accent : raised ? d.color.cap : light(d.color.text) ? "#22302a" : "#ffffff";
                  return (
                    <div key={l.id} style={{ display: "flex", background: l.bright ? shade(cap) : d.color.plate, borderRadius: round, paddingBottom: raised ? 12 : 0 }}>
                      <div style={{ display: "flex", width: 460, height: 84, alignItems: "center", justifyContent: "center", background: cap, color: !l.bright && raised ? d.color.capText : light(cap) ? "#14241b" : "#ffffff", borderRadius: round, fontSize: 30 }}>{cut(plainText(l.label || platform(l.platform).label))}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    ),
    { width: 1200, height: 630, fonts: await fonts, headers: { "cache-control": "public, max-age=300, stale-while-revalidate=86400" } },
  );
}
