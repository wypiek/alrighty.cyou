// Public data for profile widgets. Every address is fixed here and only a checked id is
// filled in, so a profile can never make the server fetch somewhere of its choosing.

export type Card = {
  title: string; sub?: string; image?: string; url?: string; round?: boolean;
  stats?: { label: string; value: string }[]; state?: "on" | "idle" | "busy" | "off"; note?: string; cover?: string;
};
type Source = { id: RegExp; keep: number; load: (id: string) => Promise<Card | null> };

const text = async (url: string, headers: Record<string, string> = {}) => {
  const r = await fetch(url, { headers: { "user-agent": "alrighty.cyou widget", "accept-language": "en", ...headers }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.text();
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = async (url: string, headers?: Record<string, string>): Promise<any> => JSON.parse(await text(url, headers));
const n = (v: unknown) => new Intl.NumberFormat("en", { notation: Number(v) >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(Number(v) || 0);
const img = (u: unknown) => (typeof u === "string" && /^https:\/\//.test(u) ? u : undefined);
const decode = (s: string) => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([\da-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");
export const og = (html: string, key: string) => {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)="${key}"[^>]+content="([^"]*)"`, "i")) ?? html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="${key}"`, "i"));
  return m ? decode(m[1]) : "";
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function discordCard(d: any): Card & { decoration?: string; tag?: string; avatar?: string } {
  const u = d.discord_user;
  const art = (a: { application_id?: string; assets?: { large_image?: string } }) => {
    const i = a.assets?.large_image;
    if (!i) return undefined;
    if (i.startsWith("mp:external/")) return "https://media.discordapp.net/external/" + i.slice(12);
    return a.application_id ? `https://cdn.discordapp.com/app-assets/${a.application_id}/${i}.png` : undefined;
  };
  const acts = (d.activities ?? []) as { type: number; name: string; state?: string; details?: string; application_id?: string; assets?: { large_image?: string } }[];
  const custom = acts.find((a) => a.type === 4)?.state;
  const game = acts.find((a) => a.type !== 4 && a.name !== "Spotify");
  const song = d.listening_to_spotify ? d.spotify : null;
  const avatar = u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=256` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`;
  return {
    title: u.global_name || u.username, image: avatar, avatar, round: true, url: `https://discord.com/users/${u.id}`,
    state: ({ online: "on", idle: "idle", dnd: "busy" } as const)[d.discord_status as "online"] ?? "off",
    sub: song ? `Listening to ${song.song}` : game ? `Playing ${game.name}` : custom,
    note: song ? song.artist : game ? [game.details, game.state].filter(Boolean).join(", ") : undefined,
    cover: song ? img(song.album_art_url) : game ? img(art(game)) : undefined,
    decoration: u.avatar_decoration_data?.asset ? `https://cdn.discordapp.com/avatar-decoration-presets/${u.avatar_decoration_data.asset}.png` : undefined,
    tag: u.primary_guild?.identity_enabled ? u.primary_guild.tag : undefined,
  };
}

const SKY: [number, string][] = [[0, "Clear"], [2, "Partly cloudy"], [3, "Overcast"], [48, "Fog"], [57, "Drizzle"], [67, "Rain"], [77, "Snow"], [82, "Showers"], [86, "Snow showers"], [99, "Thunderstorms"]];

export const SOURCES: Record<string, Source> = {
  discord: { id: /^\d{15,21}$/, keep: 15, load: async (id) => discordCard((await json(`https://api.lanyard.rest/v1/users/${id}`)).data) },
  server: { id: /^[\w-]{2,32}$/, keep: 300, load: async (id) => {
    const d = await json(`https://discord.com/api/v10/invites/${id}?with_counts=true`);
    const g = d.guild;
    return { title: g.name, sub: g.description ?? undefined, image: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128` : undefined, url: `https://discord.gg/${id}`, stats: [{ label: "online", value: n(d.approximate_presence_count) }, { label: "members", value: n(d.approximate_member_count) }] };
  } },
  github: { id: /^[a-z\d-]{1,39}$/i, keep: 1800, load: async (id) => {
    const d = await json(`https://api.github.com/users/${id}`, process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {});
    return { title: d.name || d.login, sub: d.bio ?? undefined, image: img(d.avatar_url), round: true, url: `https://github.com/${d.login}`, stats: [{ label: "repos", value: n(d.public_repos) }, { label: "followers", value: n(d.followers) }] };
  } },
  steam: { id: /^[\w-]{2,40}$/, keep: 120, load: async (id) => {
    const x = await text(`https://steamcommunity.com/${/^\d{17}$/.test(id) ? "profiles" : "id"}/${id}/?xml=1`);
    const tag = (k: string) => decode((x.match(new RegExp(`<${k}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${k}>`)) ?? [])[1] ?? "").replace(/<[^>]+>/g, " ").trim();
    if (!tag("steamID")) return null;
    const on = tag("onlineState");
    return { title: tag("steamID"), sub: tag("stateMessage"), image: img(tag("avatarFull")), url: `https://steamcommunity.com/${/^\d{17}$/.test(id) ? "profiles" : "id"}/${id}`, state: on === "offline" ? "off" : on === "in-game" ? "busy" : "on" };
  } },
  roblox: { id: /^\d{1,14}$/, keep: 600, load: async (id) => {
    const [u, f, t] = await Promise.all([json(`https://users.roblox.com/v1/users/${id}`), json(`https://friends.roblox.com/v1/users/${id}/followers/count`), json(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=150x150&format=Png`)]);
    return { title: u.displayName, sub: "@" + u.name, image: img(t.data?.[0]?.imageUrl), round: true, url: `https://www.roblox.com/users/${id}/profile`, stats: [{ label: "followers", value: n(f.count) }] };
  } },
  telegram: { id: /^\w{4,32}$/, keep: 900, load: async (id) => {
    const h = await text(`https://t.me/${id}`);
    const members = h.match(/tgme_page_extra">([^<]+)</)?.[1]?.trim();
    return og(h, "og:title") ? { title: og(h, "og:title").replace(/^Telegram: Contact /, ""), sub: og(h, "og:description") || undefined, image: img(og(h, "og:image")), round: true, url: `https://t.me/${id}`, note: members } : null;
  } },
  youtube: { id: /^@?[\w.-]{2,40}$/, keep: 1800, load: async (id) => {
    const h = await text(`https://www.youtube.com/@${id.replace(/^@/, "")}`, { cookie: "SOCS=CAI" });
    const subs = h.match(/([\d.,]+[KMB]?) subscribers/)?.[1];
    return og(h, "og:title") ? { title: og(h, "og:title"), sub: og(h, "og:description").slice(0, 140) || undefined, image: img(og(h, "og:image")), round: true, url: `https://www.youtube.com/@${id.replace(/^@/, "")}`, stats: subs ? [{ label: "subscribers", value: subs }] : undefined } : null;
  } },
  lastfm: { id: /^[\w-]{2,40}$/, keep: 30, load: async (id) => {
    const key = process.env.LASTFM_API_KEY;
    if (!key) return { title: id, sub: "This site has no Last.fm key yet", url: `https://last.fm/user/${id}` };
    const d = await json(`https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${id}&api_key=${key}&format=json&limit=1`);
    const t = [d.recenttracks?.track].flat()[0];
    return t ? { title: t.name, sub: t.artist?.["#text"], image: img(t.image?.at(-1)?.["#text"]), url: `https://last.fm/user/${id}`, note: t["@attr"]?.nowplaying ? "Playing now" : "Last played" } : null;
  } },
  weather: { id: /^[\p{L}\p{M} ,.'-]{2,60}$/u, keep: 900, load: async (id) => {
    const g = (await json(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(id.split(",")[0])}`)).results?.[0];
    if (!g) return null;
    const c = (await json(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m`)).current;
    return { title: `${Math.round(c.temperature_2m)}°C`, sub: SKY.find(([k]) => c.weather_code <= k)?.[1], note: g.name, stats: [{ label: "°F", value: String(Math.round(c.temperature_2m * 1.8 + 32)) }, { label: "km/h wind", value: String(Math.round(c.wind_speed_10m)) }, { label: "% humidity", value: String(c.relative_humidity_2m) }] };
  } },
};

const cache = new Map<string, { at: number; card: Promise<Card | null> }>();
export async function live(kind: string, id: string): Promise<Card | null> {
  const s = Object.hasOwn(SOURCES, kind) ? SOURCES[kind] : null;
  if (!s || !s.id.test(id)) return null;
  const key = kind + ":" + id.toLowerCase();
  const held = cache.get(key);
  if (held && held.at > Date.now() - s.keep * 1000) return held.card;
  if (cache.size > 5000) cache.clear();
  // If a service stops answering, the last good card stands, and it's asked again in a minute.
  const entry: { at: number; card: Promise<Card | null> } = { at: Date.now(), card: Promise.resolve(null) };
  entry.card = s.load(id).catch(() => {
    entry.at = Date.now() - (s.keep - 60) * 1000;
    return held?.card ?? null;
  });
  cache.set(key, entry);
  return entry.card;
}
