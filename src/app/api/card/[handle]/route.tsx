import { ImageResponse } from "next/og";
import type { CSSProperties } from "react";
import { BADGES, badgeArt } from "@/components/badge-icon";
import type { Doc } from "@/lib/doc";
import { platform } from "@/lib/platforms";
import { wantsWhite } from "@/profile/tone";
import { button, far, fade, mark, mix, svgUrl } from "@/server/buttons";
import { picture } from "@/server/picture";
import { docOf, earnedBadges, userByHandle, visible } from "@/server/store";
import { looks, measure, typeface } from "@/server/type";

// The renderer would fetch emoji from another server, so they're left out.
const plainText = (s: string) => s.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/gu, "").replace(/\s+/g, " ").trim();

const badgeSvg = (id: string, color: string) => {
  const [soft, solid] = badgeArt(id);
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="${color}" fill-rule="evenodd">${soft && `<path d="${soft}" opacity=".34"/>`}<path d="${solid}"/></svg>`);
};

/** The name's effect, as much of it as holds still. Colours that would be lost on the background are left out. */
function dress({ kind, color: a, color2: b }: Doc["nameFx"], size: number, page: { ink: string; paper: string }): CSSProperties {
  const px = (em: number) => `${(em * size).toFixed(1)}px`;
  const ring = (r: number, c: string) => Array.from({ length: 20 }, (_, i) => `${px(Math.cos((i / 20) * 6.283) * r)} ${px(Math.sin((i / 20) * 6.283) * r)} 0 ${c}`);
  const ink = (backgroundImage: string): CSSProperties => ({ backgroundImage, backgroundClip: "text", color: "transparent" });
  const seen = far(a, page.paper);
  switch (kind) {
    case "gradient": return seen && far(b, page.paper) ? ink(`linear-gradient(90deg, ${a}, ${b})`) : {};
    case "shine": return seen ? ink(`linear-gradient(105deg, ${a} 42%, ${b} 50%, ${a} 58%)`) : {};
    case "rainbow": case "rainbow-sparkle": return ink("linear-gradient(90deg, #ff6b6b, #ffb84d, #f6f36b, #6bf0a4, #5cc8ff, #b388ff, #ff6bcb)");
    case "chrome": return ink(wantsWhite(page.paper) ? "linear-gradient(180deg, #ffffff 8%, #aab4c2 46%, #5b6675 54%, #e8edf4 80%)" : "linear-gradient(180deg, #7b8796 8%, #38424f 46%, #10161d 54%, #6d7988 80%)");
    case "flicker": return { color: a, textShadow: `0 0 ${px(0.1)} ${a}, 0 0 ${px(0.4)} ${b}` };
    case "glitch": return { textShadow: `${px(-0.035)} 0 0 ${a}, ${px(0.035)} 0 0 ${b}` };
    case "extrude": return { color: a, textShadow: [...Array.from({ length: 8 }, (_, i) => `0 ${px(0.014 * (i + 1))} 0 ${i ? b : mix(a, b, 0.6)}`), `0 ${px(0.2)} ${px(0.18)} rgba(0,0,0,.32)`].join(", ") };
    case "outline": return { color: a, textShadow: [...ring(0.075, b), `${px(0.1)} ${px(0.12)} 0 ${b}`].join(", ") };
    case "diecut": return { color: a, textShadow: [...ring(0.11, b), `0 ${px(0.17)} ${px(0.08)} rgba(0,0,0,.4)`].join(", ") };
    case "tape": return { color: a, textTransform: "uppercase", letterSpacing: px(0.12), padding: `${px(0.16)} ${px(0.5)}`, borderRadius: 3, backgroundColor: b, backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.34), rgba(255,255,255,.16) 9%, rgba(255,255,255,0) 22%, rgba(0,0,0,0) 76%, rgba(0,0,0,.22) 92%)", textShadow: "0 -1px 0 rgba(255,255,255,.5), 0 3px 2px rgba(0,0,0,.6)", boxShadow: "0 6px 9px rgba(0,0,0,.4)", transform: "rotate(-1deg)" };
    case "display": return { color: a, padding: `${px(0.16)} ${px(0.45)}`, borderRadius: 9, backgroundColor: mix(a, b, 0.88), border: "4px solid #060708", textShadow: `0 0 ${px(0.14)} ${a}, 0 0 ${px(0.4)} ${fade(a, 0.6)}` };
    default: return {};
  }
}

/** The banner people see when a page is pasted somewhere, drawn the way the page itself looks. */
export async function GET(_: Request, { params }: { params: Promise<{ handle: string }> }) {
  const user = userByHandle((await params).handle);
  if (!visible(user)) return new Response("Not found", { status: 404 });
  const d = docOf(user), L = d.layout, b = d.badges;
  const [own, avatar, back] = await Promise.all([picture(d.meta.image, 1200, 630), picture(d.avatar, 300, 300), picture(d.bg.media || d.banner, 1200, 630)]);
  const plain = own && !d.meta.overlay, wall = own ?? back;
  const paper = wall ? "#141b18" : d.bg.gradient ? mix(d.bg.color, d.bg.color2, 0.5) : d.bg.color;
  // The page's lettering may be meant for a card in another colour than what's behind it here.
  const page = { paper, ink: !wall && far(d.color.text, paper) ? d.color.text : wantsWhite(paper) ? "#ffffff" : "#14241b" };

  const draw = async (nameFont: string, textFont: string) => {
    const [title, text, bold] = await Promise.all([typeface("title", nameFont, d.font.weight === "bold", d.font.custom), typeface("text", textFont, false, d.font.custom), typeface("bold", textFont, true, d.font.custom)]);
    const links = d.links.filter((l) => !l.hidden && l.value.trim()), rows = links.filter((l) => l.button), marks = links.filter((l) => !l.button).slice(0, 6);
    const keys = rows.slice(0, marks.length ? 3 : 4), k = looks(textFont), spacing = d.font.spacing / 100;
    const name = plainText(d.name) || user.handle, tick = b.show && !!user.verified && !b.hidden.includes("verified");
    // As big as fits on one line, or on two when that would be too small to read.
    const kind = d.nameFx.kind, room = (keys.length ? 532 : 1056) - (tick && !avatar ? 64 : 0);
    const ems = measure(title.faces, kind === "tape" ? name.toUpperCase() : name) + [...name].length * (kind === "tape" ? 0.12 : spacing) + (kind === "tape" ? 1.05 : kind === "display" ? 1 : kind === "none" ? 0 : 0.15);
    const most = (keys.length ? 86 : 100) * looks(nameFont), one = (room / ems) * 0.98;
    const size = Math.round(one >= most * 0.52 ? Math.min(most, one) : Math.min(most * 0.72, one * 1.7));
    const bio = plainText(d.bio.lines.find(Boolean) ?? "") || plainText([d.occupation, d.location].filter(Boolean).join(", "));

    const earned = b.show ? earnedBadges(user).filter((id) => !b.hidden.includes(id)) : [];
    const tint = (id: string, on: string) => (b.mono ? b.color : b.colors[id] ?? (wantsWhite(on) ? BADGES[id].light : BADGES[id].color));
    const place = (id: string) => { const i = b.order.indexOf(id); return i < 0 ? 999 : i; };
    const mine = b.show ? b.custom.filter((c) => !b.hidden.includes(c.id)) : [];
    const badges = (await Promise.all([
      ...earned.filter((id) => id !== "verified").map(async (id) => ({ id, src: badgeSvg(id, tint(id, paper)) })),
      ...mine.map(async (c) => ({ id: c.id, src: (c.image && (await picture(c.image, 80, 80, "contain"))) || badgeSvg(c.icon, b.mono ? b.color : c.color) })),
    ])).sort((x, y) => place(x.id) - place(y.id)).slice(0, 10);

    const round = L.frame === "pin" || L.frame === "orbit" ? 50 : L.frame === "photo" ? 0 : Math.min(50, L.avatarRadius);
    const tickInk = b.mono ? b.color : b.colors.verified ?? BADGES.verified.color, inset = 150 * (round / 100) * 0.293 - 21 + 7;
    const type = { bold: bold.family, size: k };
    const label = (l: Doc["links"][number]) => plainText(l.label) || platform(l.platform).label;
    const buttons = await Promise.all(keys.map((l, i) => button(d, l, i, page, label(l), type)));
    const tiles = await Promise.all(marks.map((l, i) => mark(d, l, i, page)));
    const icons = tiles.length > 0 && <div style={{ display: "flex", gap: 20, marginTop: keys.length ? 6 : 28 }}>{tiles}</div>;
    const gap = L.button === "print" ? 6 : L.button === "neon" || L.button === "ink" || L.button === "draft" || L.button === "key" ? 32 : 24;
    const loose = L.button === "sticker" || L.button === "tape";

    const res = new ImageResponse(
      (
        <div style={{ width: 1200, height: 630, display: "flex", position: "relative", backgroundColor: d.bg.color, ...(d.bg.gradient && { backgroundImage: `linear-gradient(${d.bg.angle}deg, ${d.bg.color}, ${d.bg.color2})` }), fontFamily: text.family, color: page.ink }}>
          {wall && <img src={wall} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />}
          {wall && !plain && <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", backgroundImage: "linear-gradient(90deg, rgba(8,14,11,.82), rgba(8,14,11,.4))" }} />}
          {!plain && (
            <div style={{ display: "flex", alignItems: "center", gap: 64, padding: "0 72px", width: "100%" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", flex: 1, minWidth: 0 }}>
                {avatar && (
                  <div style={{ display: "flex", position: "relative", width: 150, height: 150, marginBottom: 26 }}>
                    <img src={avatar} width={150} height={150} style={{ borderRadius: round * 1.5 }} alt="" />
                    {tick && <div style={{ position: "absolute", right: inset, bottom: inset, width: 42, height: 42, borderRadius: 21, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: wantsWhite(tickInk) ? "#ffffff" : "#0c0f14", boxShadow: "0 1px 4px rgba(0,0,0,.3)" }}><img src={badgeSvg("verified", tickInk)} width={35} height={35} alt="" /></div>}
                  </div>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 16, maxWidth: "100%" }}>
                  <div style={{ display: "block", minWidth: 0, lineClamp: 2, fontFamily: title.family, fontSize: size, letterSpacing: spacing * size, lineHeight: 1.15 / Math.max(1, looks(nameFont)), ...dress(d.nameFx, size, page) }}>{name}</div>
                  {tick && !avatar && <img src={badgeSvg("verified", tint("verified", paper))} width={48} height={48} style={{ flexShrink: 0 }} alt="" />}
                </div>
                {bio && <div style={{ display: "block", lineClamp: 2, fontSize: 31 * k, letterSpacing: spacing * 31, lineHeight: 1.35 / Math.max(1, k), marginTop: kind === "tape" || kind === "display" ? 24 : 14 }}>{bio}</div>}
                {badges.length > 0 && <div style={{ display: "flex", gap: 13, marginTop: 20 }}>{badges.map((x) => <img key={x.id} src={x.src} width={38} height={38} alt="" />)}</div>}
                {!keys.length && icons}
                <div style={{ display: "flex", marginTop: 24, fontSize: 25 * k, opacity: 0.8 }}>{`alrighty.cyou/${user.handle}`}</div>
              </div>
              {keys.length > 0 && <div style={{ display: "flex", flexDirection: "column", alignItems: loose ? "flex-start" : "stretch", width: 460, flexShrink: 0, gap }}>{buttons}{icons}</div>}
            </div>
          )}
        </div>
      ),
      { width: 1200, height: 630, fonts: [...title.faces, ...text.faces, ...bold.faces] },
    );
    // Read it here, so that a font the renderer can't use is found out while there's still time to do without.
    return res.arrayBuffer();
  };

  const png = await draw(d.font.nameFamily, d.font.family).catch(() => draw("rubik", "rubik"));
  return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=300, stale-while-revalidate=86400" } });
}
