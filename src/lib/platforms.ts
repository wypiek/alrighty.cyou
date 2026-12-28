// id, label, link prefix, hint, group, brand colour.
// A prefix of "url" means the whole address is typed in; an empty one means there is
// nothing to open, so pressing it copies the value.
const ROWS: [string, string, string, string, string, string][] = [
  ["website","Website","url","https://example.com","Basics","#8fa3bf"],
  ["email","Email","mailto:","you@example.com","Basics","#8fa3bf"],
  ["custom","Custom link","url","https://example.com","Basics","#8fa3bf"],
  ["discord","Discord","","username","Social","#5865f2"],
  ["instagram","Instagram","https://instagram.com/","username","Social","#ff0069"],
  ["tiktok","TikTok","https://tiktok.com/@","username","Social","#000000"],
  ["youtube","YouTube","https://youtube.com/@","handle","Social","#ff0000"],
  ["x","X","https://x.com/","username","Social","#000000"],
  ["twitch","Twitch","https://twitch.tv/","username","Social","#9146ff"],
  ["snapchat","Snapchat","https://snapchat.com/add/","username","Social","#fffc00"],
  ["threads","Threads","https://threads.net/@","username","Social","#000000"],
  ["bluesky","Bluesky","https://bsky.app/profile/","you.bsky.social","Social","#1185fe"],
  ["mastodon","Mastodon","url","https://mastodon.social/@you","Social","#6364ff"],
  ["reddit","Reddit","https://reddit.com/user/","username","Social","#ff4500"],
  ["facebook","Facebook","https://facebook.com/","username","Social","#0866ff"],
  ["linkedin","LinkedIn","https://linkedin.com/in/","username","Social","#0a66c2"],
  ["pinterest","Pinterest","https://pinterest.com/","username","Social","#bd081c"],
  ["tumblr","Tumblr","https://tumblr.com/","blog","Social","#36465d"],
  ["vk","VK","https://vk.com/","username","Social","#0077ff"],
  ["bereal","BeReal","https://bere.al/","username","Social","#000000"],
  ["vsco","VSCO","https://vsco.co/","username","Social","#000000"],
  ["kick","Kick","https://kick.com/","username","Social","#53fc19"],
  ["rumble","Rumble","https://rumble.com/user/","username","Social","#85c742"],
  ["odysee","Odysee","https://odysee.com/@","channel","Social","#ef1970"],
  ["bilibili","Bilibili","https://space.bilibili.com/","user id","Social","#00a1d6"],
  ["tellonym","Tellonym","https://tellonym.me/","username","Social","#0099cc"],
  ["gravatar","Gravatar","https://gravatar.com/","username","Social","#1e8cbe"],
  ["quora","Quora","https://quora.com/profile/","name","Social","#b92b27"],
  ["telegram","Telegram","https://t.me/","username","Chat","#26a5e4"],
  ["whatsapp","WhatsApp","https://wa.me/","number with country code","Chat","#25d366"],
  ["signal","Signal","url","https://signal.me/#eu/...","Chat","#3b45fd"],
  ["matrix","Matrix","https://matrix.to/#/","@you:matrix.org","Chat","#000000"],
  ["line","LINE","https://line.me/ti/p/~","line id","Chat","#00c300"],
  ["wechat","WeChat","","wechat id","Chat","#07c160"],
  ["session","Session","","session id","Chat","#000000"],
  ["guilded","Guilded","https://guilded.gg/","username","Chat","#f5c400"],
  ["teamspeak","TeamSpeak","","server address","Chat","#4b69b6"],
  ["keybase","Keybase","https://keybase.io/","username","Chat","#33a0ff"],
  ["spotify","Spotify","https://open.spotify.com/user/","user id","Music","#1ed760"],
  ["applemusic","Apple Music","url","https://music.apple.com/...","Music","#fa243c"],
  ["soundcloud","SoundCloud","https://soundcloud.com/","username","Music","#ff5500"],
  ["youtubemusic","YouTube Music","https://music.youtube.com/@","handle","Music","#ff0000"],
  ["bandcamp","Bandcamp","url","https://you.bandcamp.com","Music","#408294"],
  ["tidal","Tidal","url","https://tidal.com/artist/...","Music","#000000"],
  ["deezer","Deezer","url","https://deezer.com/profile/...","Music","#a238ff"],
  ["lastdotfm","Last.fm","https://last.fm/user/","username","Music","#d51007"],
  ["statsfm","stats.fm","https://stats.fm/","username","Music","#1ed760"],
  ["genius","Genius","https://genius.com/","username","Music","#ffff64"],
  ["audiomack","Audiomack","https://audiomack.com/","username","Music","#ffa200"],
  ["mixcloud","Mixcloud","https://mixcloud.com/","username","Music","#5000ff"],
  ["beatport","Beatport","url","https://beatport.com/artist/...","Music","#01ff95"],
  ["steam","Steam","https://steamcommunity.com/id/","custom id","Games","#000000"],
  ["roblox","Roblox","https://roblox.com/users/","user id","Games","#000000"],
  ["xbox","Xbox","","gamertag","Games","#107c10"],
  ["playstation","PlayStation","","PSN id","Games","#0070d1"],
  ["nintendo","Nintendo","","friend code","Games","#e60012"],
  ["epicgames","Epic Games","","display name","Games","#313131"],
  ["riotgames","Riot Games","","name#tag","Games","#eb0029"],
  ["valorant","Valorant","","name#tag","Games","#fa4454"],
  ["leagueoflegends","League of Legends","","name#tag","Games","#c28f2c"],
  ["battledotnet","Battle.net","","name#1234","Games","#4381c3"],
  ["ea","EA","","EA id","Games","#000000"],
  ["ubisoft","Ubisoft","","username","Games","#000000"],
  ["minecraft","Minecraft","https://namemc.com/profile/","username","Games","#62b47a"],
  ["osu","osu!","https://osu.ppy.sh/users/","username","Games","#ff66aa"],
  ["faceit","FACEIT","https://faceit.com/en/players/","username","Games","#ff5500"],
  ["medal","Medal","https://medal.tv/u/","username","Games","#ffb84d"],
  ["chessdotcom","Chess.com","https://chess.com/member/","username","Games","#81b64c"],
  ["lichess","Lichess","https://lichess.org/@/","username","Games","#000000"],
  ["itchdotio","itch.io","url","https://you.itch.io","Games","#fa5c5c"],
  ["modrinth","Modrinth","https://modrinth.com/user/","username","Games","#00af5c"],
  ["curseforge","CurseForge","https://curseforge.com/members/","username","Games","#f16436"],
  ["speedrun","Speedrun.com","https://speedrun.com/users/","username","Games","#f2c84b"],
  ["github","GitHub","https://github.com/","username","Making","#181717"],
  ["gitlab","GitLab","https://gitlab.com/","username","Making","#fc6d26"],
  ["stackoverflow","Stack Overflow","https://stackoverflow.com/users/","user id","Making","#f58025"],
  ["npm","npm","https://npmjs.com/~","username","Making","#cb3837"],
  ["docker","Docker Hub","https://hub.docker.com/u/","username","Making","#6172ff"],
  ["huggingface","Hugging Face","https://huggingface.co/","username","Making","#ffd21e"],
  ["kaggle","Kaggle","https://kaggle.com/","username","Making","#20beff"],
  ["leetcode","LeetCode","https://leetcode.com/u/","username","Making","#ffa116"],
  ["replit","Replit","https://replit.com/@","username","Making","#f26207"],
  ["codepen","CodePen","https://codepen.io/","username","Making","#8fa3bf"],
  ["producthunt","Product Hunt","https://producthunt.com/@","username","Making","#da552f"],
  ["devdotto","DEV","https://dev.to/","username","Making","#0a0a0a"],
  ["hashnode","Hashnode","https://hashnode.com/@","username","Making","#2962ff"],
  ["behance","Behance","https://behance.net/","username","Making","#1769ff"],
  ["dribbble","Dribbble","https://dribbble.com/","username","Making","#ea4c89"],
  ["figma","Figma","https://figma.com/@","username","Making","#f24e1e"],
  ["artstation","ArtStation","https://artstation.com/","username","Making","#13aff0"],
  ["deviantart","DeviantArt","https://deviantart.com/","username","Making","#05cc47"],
  ["pixiv","pixiv","https://pixiv.net/users/","user id","Making","#0096fa"],
  ["unsplash","Unsplash","https://unsplash.com/@","username","Making","#000000"],
  ["medium","Medium","https://medium.com/@","username","Making","#000000"],
  ["substack","Substack","url","https://you.substack.com","Making","#ff6719"],
  ["wattpad","Wattpad","https://wattpad.com/user/","username","Making","#ff500a"],
  ["fiverr","Fiverr","https://fiverr.com/","username","Making","#1dbf73"],
  ["upwork","Upwork","url","https://upwork.com/freelancers/...","Making","#6fda44"],
  ["letterboxd","Letterboxd","https://letterboxd.com/","username","Watching and reading","#202830"],
  ["imdb","IMDb","https://imdb.com/user/","user id","Watching and reading","#f5c518"],
  ["trakt","Trakt","https://trakt.tv/users/","username","Watching and reading","#9f42c6"],
  ["myanimelist","MyAnimeList","https://myanimelist.net/profile/","username","Watching and reading","#2e51a2"],
  ["anilist","AniList","https://anilist.co/user/","username","Watching and reading","#02a9ff"],
  ["crunchyroll","Crunchyroll","url","https://crunchyroll.com/...","Watching and reading","#ff5e00"],
  ["goodreads","Goodreads","https://goodreads.com/","username","Watching and reading","#1e1914"],
  ["strava","Strava","https://strava.com/athletes/","athlete id","Watching and reading","#fc4c02"],
  ["duolingo","Duolingo","https://duolingo.com/profile/","username","Watching and reading","#58cc02"],
  ["patreon","Patreon","https://patreon.com/","username","Support and money","#000000"],
  ["kofi","Ko-fi","https://ko-fi.com/","username","Support and money","#ff6433"],
  ["buymeacoffee","Buy Me a Coffee","https://buymeacoffee.com/","username","Support and money","#ffdd00"],
  ["boosty","Boosty","https://boosty.to/","username","Support and money","#f15f2c"],
  ["throne","Throne","https://throne.com/","username","Support and money","#c9a7ff"],
  ["gumroad","Gumroad","url","https://you.gumroad.com","Support and money","#ff90e8"],
  ["etsy","Etsy","https://etsy.com/shop/","shop","Support and money","#f16521"],
  ["paypal","PayPal","https://paypal.me/","username","Support and money","#002991"],
  ["cashapp","Cash App","https://cash.app/$","cashtag","Support and money","#00c244"],
  ["venmo","Venmo","https://venmo.com/u/","username","Support and money","#008cff"],
  ["revolut","Revolut","https://revolut.me/","username","Support and money","#191c1f"],
  ["bitcoin","Bitcoin","","address","Support and money","#f7931a"],
  ["ethereum","Ethereum","","address","Support and money","#3c3c3d"],
  ["solana","Solana","","address","Support and money","#9945ff"],
  ["litecoin","Litecoin","","address","Support and money","#a6a9aa"],
  ["monero","Monero","","address","Support and money","#ff6600"],
  ["dogecoin","Dogecoin","","address","Support and money","#c2a633"],
  ["tether","Tether","","address","Support and money","#50af95"],
  ["xrp","XRP","","address","Support and money","#25a768"],
];

export type Platform = { id: string; label: string; prefix: string; hint: string; group: string; color: string };
export const PLATFORMS: Platform[] = ROWS.map(([id, label, prefix, hint, group, color]) => ({ id, label, prefix, hint, group, color }));
const byId = new Map(PLATFORMS.map((p) => [p.id, p]));
export const platform = (id: string): Platform => byId.get(id) ?? byId.get("website")!;

/** Only addresses a visitor can safely be sent to. */
export function safeUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s);
    return ["http:", "https:", "mailto:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

export function linkUrl(link: { platform: string; value: string }): string {
  const p = platform(link.platform);
  const v = link.value.trim();
  if (!v || !p.prefix) return "";
  if (p.prefix === "url" || /^https?:\/\//i.test(v)) return safeUrl(v);
  if (p.prefix === "mailto:") return /^[^\s@]+@[^\s@]+$/.test(v) ? "mailto:" + encodeURIComponent(v).replace("%40", "@") : "";
  return p.prefix + v.replace(/^@/, p.id === "matrix" ? "@" : "").split("/").map(encodeURIComponent).join("/").replace(/%40/g, "@").replace(/%3A/g, ":");
}

/** Brand colours too dark to read on most cards are lifted. */
export function iconColor(id: string): string {
  const c = platform(id).color;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 60 ? "#ffffff" : c;
}
