import { body, currentUser, limit, route, store } from "@/lib/server";

const BOT = /bot|crawl|spider|slurp|preview|headless|facebookexternalhit|whatsapp|curl|wget/i;

export const POST = route(async (req) => {
  limit(req, "hit", 120, 1);
  if (BOT.test(req.headers.get("user-agent") ?? "bot")) return;
  const { handle, kind, detail } = await body(req, 5000);
  if ((await currentUser())?.handle === handle) return;
  if (kind === "view" || kind === "click") store().hit(String(handle), kind, String(detail ?? ""));
});
