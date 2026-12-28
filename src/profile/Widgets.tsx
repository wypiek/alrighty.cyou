"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { Doc, WidgetT } from "@/lib/doc";
import { safeUrl } from "@/lib/platforms";
import { useLive, useNow, type LiveCard } from "./hooks";

export const Glyph = ({ id, size, color }: { id: string; size?: number; color?: string }) => (
  <i className="pf-glyph" style={{ width: size, height: size, background: color, maskImage: `url(/icons/${id}.svg)`, WebkitMaskImage: `url(/icons/${id}.svg)` }} />
);

export const WIDGET_INFO: Record<WidgetT["type"], { label: string; icon: string; field?: string; hint?: string; say?: string }> = {
  discord: { label: "Discord status", icon: "discord", field: "Discord user ID", hint: "123456789012345678", say: "Join discord.gg/lanyard so your status can be read, then paste your user ID. To find it, turn on Developer Mode in Discord, right-click your name and choose Copy User ID." },
  server: { label: "Discord server", icon: "discord", field: "Invite code", hint: "abc123" },
  spotify: { label: "Spotify", icon: "spotify", field: "Song, album, playlist or artist link", hint: "https://open.spotify.com/track/..." },
  applemusic: { label: "Apple Music", icon: "applemusic", field: "Song, album or playlist link", hint: "https://music.apple.com/..." },
  soundcloud: { label: "SoundCloud", icon: "soundcloud", field: "Track or playlist link", hint: "https://soundcloud.com/..." },
  youtube: { label: "YouTube", icon: "youtube", field: "Video link or channel handle", hint: "@channel" },
  twitch: { label: "Twitch stream", icon: "twitch", field: "Channel", hint: "channel" },
  github: { label: "GitHub", icon: "github", field: "Username", hint: "username" },
  steam: { label: "Steam", icon: "steam", field: "Custom ID or 17-digit ID", hint: "username" },
  roblox: { label: "Roblox", icon: "roblox", field: "User ID", hint: "123456" },
  telegram: { label: "Telegram channel", icon: "telegram", field: "Channel name", hint: "channel" },
  lastfm: { label: "Last.fm", icon: "lastdotfm", field: "Username", hint: "username" },
  weather: { label: "Weather", icon: "", field: "City", hint: "Lisbon" },
  clock: { label: "Local time", icon: "", field: "Time zone" },
  countdown: { label: "Countdown", icon: "", field: "Date" },
  image: { label: "Picture", icon: "" },
  note: { label: "Text", icon: "" },
};

function embedFor(w: WidgetT, host: string): { src: string; h: number } | null {
  const v = w.value.trim();
  if (w.type === "spotify") {
    const m = v.match(/open\.spotify\.com\/(?:intl-\w+\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{10,30})/);
    return m && { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`, h: m[1] === "track" || m[1] === "episode" ? 152 : 352 };
  }
  if (w.type === "applemusic") {
    const m = v.match(/^https:\/\/(?:embed\.)?music\.apple\.com\/([\w/%.~-]+(?:\?i=\d+)?)/);
    return m && { src: `https://embed.music.apple.com/${m[1]}`, h: /\?i=|\/song\//.test(m[1]) ? 175 : 450 };
  }
  if (w.type === "soundcloud") return /^https:\/\/(?:www\.|on\.)?soundcloud\.com\/[\w/-]+/.test(v) ? { src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(v.split("?")[0])}&show_teaser=false&visual=false`, h: 166 } : null;
  if (w.type === "youtube") {
    const m = v.match(/(?:youtu\.be\/|v=|shorts\/|live\/|embed\/)([\w-]{11})/);
    return m && { src: `https://www.youtube-nocookie.com/embed/${m[1]}`, h: 0 };
  }
  if (w.type === "twitch") return /^\w{3,25}$/.test(v) ? { src: `https://player.twitch.tv/?channel=${v}&parent=${host}&autoplay=false`, h: 0 } : null;
  return null;
}

export function Widget({ w, doc }: { w: WidgetT; doc: Doc }) {
  const [host, setHost] = useState("");
  useEffect(() => setHost(location.hostname), []);
  switch (w.type) {
    case "clock": return <Clock w={w} />;
    case "countdown": return <Countdown w={w} />;
    case "note": return <Box><div className="pf-note">{w.title && <b>{w.title}</b>}{w.body && <p>{w.body}</p>}{!w.title && !w.body && <Empty>Write something here.</Empty>}</div></Box>;
    case "image": {
      if (!w.value.startsWith("/u/")) return <Box><Empty>No picture yet.</Empty></Box>;
      const img = <img className="pf-pic" src={w.value} alt={w.title} loading="lazy" />;
      const url = safeUrl(w.extra);
      return <Box flush>{url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow">{img}</a> : img}</Box>;
    }
    default: {
      const e = embedFor(w, host);
      if (e && host) return <Box flush><iframe className="pf-embed" src={e.src} title={WIDGET_INFO[w.type].label} loading="lazy" style={e.h ? { height: e.h } : { aspectRatio: "16/9" }} allow="encrypted-media; fullscreen; picture-in-picture; clipboard-write" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation" /></Box>;
      if (["spotify", "applemusic", "soundcloud", "twitch"].includes(w.type)) return <Box><Empty>Paste a {WIDGET_INFO[w.type].label} link to fill this.</Empty></Box>;
      return <Live w={w} doc={doc} />;
    }
  }
}

const Box = ({ children, flush }: { children: ReactNode; flush?: boolean }) => <div className="pf-widget" data-flush={flush || undefined}>{children}</div>;
const Empty = ({ children }: { children: ReactNode }) => <p className="pf-empty">{children}</p>;

function Live({ w, doc }: { w: WidgetT; doc: Doc }) {
  const info = WIDGET_INFO[w.type];
  const id = (w.value || (w.type === "discord" ? doc.discord.id : "")).trim().replace(w.type === "telegram" || w.type === "roblox" ? /^@|^https:\/\/t\.me\// : /^https:\/\/discord(?:\.gg|(?:app)?\.com\/invite)\//, "");
  const card = useLive(w.type, id, w.type === "discord" || w.type === "lastfm" ? 20 : 300);
  if (!id) return <Box><Empty>Add your {info.label} details to fill this.</Empty></Box>;
  if (card === undefined) return <Box><div className="pf-live" aria-busy><span className="pf-live-img pf-wait" /><span className="pf-live-text"><i className="pf-wait" style={{ width: "46%" }} /><i className="pf-wait" style={{ width: "70%" }} /></span></div></Box>;
  if (!card) return <Box><Empty>{info.label} isn’t answering right now.</Empty></Box>;
  return <Box><CardBody card={card} icon={info.icon} doc={doc} discord={w.type === "discord"} /></Box>;
}

export function CardBody({ card, icon, doc, discord }: { card: LiveCard; icon: string; doc: Doc; discord?: boolean }) {
  const activity = !discord || doc.discord.activity;
  const sub = activity ? card.sub || (discord ? doc.discord.idle || STATE[card.state ?? "off"] : "") : doc.discord.idle || STATE[card.state ?? "off"];
  const inner = (
    <>
      {card.image && (
        <span className="pf-live-img" data-round={card.round || undefined}>
          <img src={card.image} alt="" referrerPolicy="no-referrer" />
          {card.state && <i className="pf-dot" data-state={card.state} />}
        </span>
      )}
      <span className="pf-live-text">
        <b>{card.title}{discord && doc.discord.tag && card.tag && <em className="pf-tag">{card.tag}</em>}</b>
        {sub && <span>{sub}</span>}
        {activity && card.note && <span>{card.note}</span>}
        {card.stats && <span className="pf-live-stats">{card.stats.map((s) => <span key={s.label}><b>{s.value}</b> {s.label}</span>)}</span>}
      </span>
      {activity && card.cover ? <img className="pf-cover" src={card.cover} alt="" referrerPolicy="no-referrer" /> : icon ? <Glyph id={icon} size={18} /> : null}
    </>
  );
  return card.url ? <a className="pf-live" href={card.url} target="_blank" rel="noopener noreferrer nofollow">{inner}</a> : <div className="pf-live">{inner}</div>;
}
const STATE = { on: "Online", idle: "Away", busy: "Do not disturb", off: "Offline" };

function Clock({ w }: { w: WidgetT }) {
  const now = useNow();
  const zone = w.value || undefined;
  const fmt = (o: Intl.DateTimeFormatOptions) => {
    try { return new Intl.DateTimeFormat("en-GB", { timeZone: zone, ...o }).format(now ?? 0); } catch { return "--"; }
  };
  return (
    <Box>
      <div className="pf-time">
        <span><b>{now ? fmt({ hour: "2-digit", minute: "2-digit" }) : "--:--"}</b>{now && <small>{fmt({ second: "2-digit" }).padStart(2, "0")}</small>}</span>
        <span>{w.title || "My local time"}{now && `, ${fmt({ weekday: "long" })}`}</span>
      </div>
    </Box>
  );
}
function Countdown({ w }: { w: WidgetT }) {
  const now = useNow();
  const end = Date.parse(w.value);
  if (!end) return <Box><Empty>Pick a date to count down to.</Empty></Box>;
  const left = Math.max(0, Math.floor((end - (now ?? end)) / 1000));
  const parts = [["days", Math.floor(left / 86400)], ["hours", Math.floor(left / 3600) % 24], ["min", Math.floor(left / 60) % 60], ["sec", left % 60]] as const;
  return (
    <Box>
      <div className="pf-count">
        <span>{now && !left ? w.body || "It’s here." : w.title || "Counting down"}</span>
        <div>{parts.map(([k, v]) => <span key={k}><b>{String(v).padStart(2, "0")}</b>{k}</span>)}</div>
      </div>
    </Box>
  );
}
