import { parseHandle } from "@/lib/doc";
import { limit, route, store } from "@/lib/server";

export const GET = route(async (req) => {
  limit(req, "handle", 90, 1);
  const handle = parseHandle(new URL(req.url).searchParams.get("q"));
  return { handle, free: !store().isTaken(handle) };
});
