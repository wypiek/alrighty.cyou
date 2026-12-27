export class ApiError extends Error {
  status: number;
  field?: string;
  constructor(status: number, message: string, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  const raw = body instanceof Blob;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: body && !raw ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong. Try again.", data.field);
  return data as T;
}

const SITES: Record<string, string> = {
  "instagram.com": "Instagram", "tiktok.com": "TikTok", "youtube.com": "YouTube", "youtu.be": "YouTube", "x.com": "X",
  "twitter.com": "X", "facebook.com": "Facebook", "github.com": "GitHub", "linkedin.com": "LinkedIn", "twitch.tv": "Twitch",
  "open.spotify.com": "Spotify", "soundcloud.com": "SoundCloud", "bandcamp.com": "Bandcamp", "discord.gg": "Discord",
  "t.me": "Telegram", "wa.me": "WhatsApp", "bsky.app": "Bluesky", "etsy.com": "Etsy", "patreon.com": "Patreon",
  "ko-fi.com": "Ko-fi", "pinterest.com": "Pinterest", "threads.net": "Threads", "threads.com": "Threads", "substack.com": "Substack",
};

/** A sensible label for a freshly pasted link, so most people never have to type one. */
export function titleFor(url: string): string {
  if (url.startsWith("mailto:")) return "Email me";
  if (url.startsWith("tel:")) return "Call me";
  const { hostname } = new URL(url);
  const host = hostname.replace(/^(www|m)\./, "");
  return SITES[host] ?? Object.entries(SITES).find(([h]) => host.endsWith(`.${h}`))?.[1] ?? host;
}
