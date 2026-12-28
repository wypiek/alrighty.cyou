// Verified, Staff and Developer are only ever given out by the site. This is what stops a home-made badge,
// or a tick after a name, from passing for one.

/** Marks people can put on badges they make. The tick and the brackets belong to Verified and Developer. */
export const BADGE_ART = ["star", "heart", "bolt", "crown", "gem", "moon", "leaf", "note", "game", "brush", "paw", "skull"] as const;

/** Badges that come from the site. One somebody made can't go by any of these ids. */
export const SITE_BADGES = ["owner", "verified", "developer", "staff", "early", "year", "hundred", "tenk", "million", "maker", "host", "locked", "winter"] as const;
export type SiteBadge = (typeof SITE_BADGES)[number];

const TICKS = /[\u2611\u2705\u2713\u2714\u237b\u{1f5f8}\u{1f5f9}\u{1fbb1}]\ufe0f?/gu;
export const untick = (s: string) => s.replace(TICKS, "").trim();
/** Characters that turn the text around them backwards, so "deifireV" would read the other way. */
export const unturn = (s: string) => s.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");

// Letters from other alphabets, and digits and signs, that read as Latin ones.
const LOOKS: Record<string, string> = {};
for (const [to, from] of Object.entries({
  a: "аαɑᴀ4@", b: "вьβʙ8", c: "сϲᴄ¢", d: "ԁɗᴅ", e: "еёєεᴇ3€", f: "ғƒꜰ", g: "ɡɢ9", h: "һнʜ", i: "іїιɪıӏlʟ1!|¡", j: "јᴊ", k: "кκᴋ", m: "мᴍ", n: "пηɴ", o: "оοσᴏø0",
  p: "рρᴘ", r: "гʀᴙя", s: "ѕꜱ5$", t: "тτᴛ7+", u: "υᴜ", v: "ѵνᴠ", w: "ѡωᴡ", x: "хχ", y: "уγʏ", z: "ᴢ2",
})) for (const c of from) LOOKS[c] = to;
/** Letters in circles and squares, which Unicode doesn't count as letters. */
const boxed = (c: string) => {
  const n = c.codePointAt(0)!;
  for (const start of [0x1f130, 0x1f150, 0x1f170, 0x1f1e6]) if (n >= start && n < start + 26) return String.fromCharCode(97 + n - start);
  return c;
};
const fold = (s: string) => [...[...s].map(boxed).join("").normalize("NFKD").replace(/[\p{M}\p{Cf}\u115f\u1160\u3164\uffa0]/gu, "").toLowerCase()].map((c) => LOOKS[c] ?? c).join("");
const once = (s: string) => s.replace(/(.)\1+/g, "$1");
const word = (s: string) => once(fold(s));

/** Said anywhere in a word, these claim to come from the site. */
const PARTS = ["verif", "weryf", "developer", "moderator", "administrat", "alrighty"].map(word);
const SLIPS = ["verfi", "veryfi", "varif"].map(word);
/** These only do as a word by themselves: "Badminton" and "Devon" are nobody's business. */
const WORDS = new Set(["mod", "mods", "dev", "devs", "develop", "official", "oficial", "officially"].map(fold));
const ENDS = /(?<!flag|di)staf[sz]?$|admins?$/;
/** These only do as the whole badge: "Cat owner" is fine. */
const WHOLE = new Set(["owner", "coowner", "siteowner", "founder", "cofounder", "ceo"].map(fold));
/** Words that change nothing: "The real owner" is still "Owner". */
const FILLER = new Set(["the", "a", "an", "this", "real", "true", "only", "main", "head", "of", "site", "website", "web", "platform", "project", "server", "app"].map(fold));
const OTHER = /w[łl]a[śs]ciciel|владелец|вериф|провер|админ|разработ|модератор|認証|认证|公式|官方|인증/i;

/** Whether a badge name says something only the site can say. */
export function claims(name: string): boolean {
  if (untick(name) !== name.trim() || /\u221a/.test(name) || OTHER.test(name.normalize("NFKC"))) return true;
  // Digits and signs are read as the letters they stand in for, and as nothing at all: "ver1fied", "Staff 1!".
  return [name, name.replace(/[\d!¡|+$@€¢]/g, " ")].some((s) => {
    const words = fold(s).split(/[^a-z]+/).filter(Boolean), all = words.join("");
    // "s t a f f" and "V.E.R.I.F.I.E.D" are one word.
    const spelled = words.length > 1 && words.every((w) => w.length < 3);
    return [...words, ...(spelled ? [all] : [])].some((w) => WORDS.has(w) || ENDS.test(once(w)) || [...PARTS, ...SLIPS].some((p) => once(w).includes(p)))
      || PARTS.some((p) => once(all).startsWith(p)) || WHOLE.has(all) || WHOLE.has(words.filter((w) => !FILLER.has(w)).join(""));
  });
}
/** Names that would let a page's address do the same. Looser, since plenty of people are john.dev. */
const HANDLES = new Set(["staff", "admin", "administrator", "moderator"].map(fold));
export function claimsHandle(handle: string): boolean {
  const words = fold(handle).split(/[^a-z]+/).filter(Boolean), all = words.join("");
  return [word("verif"), word("alrighty")].some((p) => once(all).includes(p)) || words.some((w) => HANDLES.has(w)) || all === fold("developer") || ["owner", "siteowner", "theowner"].some((w) => all === fold(w));
}
