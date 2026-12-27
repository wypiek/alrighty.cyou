"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { renderSVG } from "uqr";
import type { Block, Shape } from "@/lib/doc";
import { RADIUS, themeOf, themeVars } from "@/lib/themes";
import { Key } from "./keys";
import TactileButton from "./originkit/ui/tactile-button";

export type BioProps = {
  handle: string; name: string; bio: string; theme: string; shape: Shape;
  avatar: string | null; hasContact: boolean; blocks: Block[];
  /** In the editor and on the front page: keys press, but go nowhere and count nothing. */
  preview?: boolean;
};

function report(handle: string, kind: "view" | "click", detail: string) {
  const body = new Blob([JSON.stringify({ handle, kind, detail })], { type: "application/json" });
  navigator.sendBeacon?.("/api/hit", body);
}

export function BioPage(p: BioProps) {
  const theme = themeOf(p.theme);
  const radius = RADIUS[p.shape];
  const [panel, setPanel] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = `https://alrighty.cyou/${p.handle}`;

  useEffect(() => {
    if (!p.preview) report(p.handle, "view", document.referrer);
  }, [p.preview, p.handle]);

  async function share() {
    if (p.preview) return;
    if (navigator.share) {
      await navigator.share({ title: p.name || p.handle, url: address }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(address).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }, () => setPanel(true));
  }

  const Name = p.preview ? "p" : "h1";
  return (
    <div className="bio" style={{ ...themeVars(theme), "--radius": `${radius}px` } as CSSProperties}>
      <div className="bio-column">
        <header>
          {p.avatar && <span className="portrait"><img src={p.avatar} alt="" width={104} height={104} /></span>}
          <Name className="bio-name">{p.name || p.handle}</Name>
          {p.bio && <p className="bio-text">{p.bio}</p>}
        </header>

        <div className="bio-blocks">
          {p.blocks.map((b) => {
            if (b.type === "heading") return <h2 key={b.id}>{b.text}</h2>;
            if (b.type === "text") return <p key={b.id} className="bio-text">{b.text}</p>;
            const key = b.bright ? theme.bright : theme.key;
            return (
              <div key={b.id} onClick={(e) => (p.preview ? e.preventDefault() : report(p.handle, "click", b.id))}>
                <TactileButton
                  link={b.url}
                  rel="nofollow ugc noopener"
                  label={<span className="bio-label">{b.title}{b.note && <small>{b.note}</small>}</span>}
                  fill={key.cap} textColor={key.text}
                  hover={{ fill: theme.hover, textColor: theme.hoverText }}
                  base={{ color: key.plate, offsetX: 0, offsetY: 7 }}
                  border={{ borderRadius: radius }}
                  padding="15px 20px"
                  font={{ whiteSpace: "normal", overflowWrap: "anywhere", fontSize: 17, fontWeight: 600, lineHeight: 1.3 }}
                  style={{ display: "block" }}
                />
              </div>
            );
          })}
          {p.blocks.length === 0 && <p className="bio-text">{p.preview ? "Your links will show up here." : "Nothing here yet. Check back soon."}</p>}
        </div>

        <div className="bio-tools">
          {p.hasContact && (p.preview
            ? <Key small>Save contact</Key>
            : <a className="key key-small" href={`/vcard/${p.handle}`}><span className="cap">Save contact</span></a>)}
          <Key small onClick={share}>{copied ? "Link copied" : "Share"}</Key>
          <Key small aria-expanded={panel} aria-pressed={panel} onClick={() => setPanel(!panel)}>QR code</Key>
        </div>
        {panel && (
          <div className="qr">
            <div role="img" aria-label={`QR code for ${address}`} dangerouslySetInnerHTML={{ __html: renderSVG(address, { border: 2 }) }} />
            <p>alrighty.cyou/{p.handle}</p>
          </div>
        )}
        {!p.preview && <a className="bio-made" href="/">Made with alrighty. Get your own page</a>}
      </div>
    </div>
  );
}
