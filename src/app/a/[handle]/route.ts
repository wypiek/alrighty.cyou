import { route, store } from "@/lib/server";

/** Avatars. The page links them with ?v=<tag>, so they can be cached for good. */
export const GET = route(async (_req, ctx: { params: Promise<{ handle: string }> }) => {
  const found = store().avatar((await ctx.params).handle);
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(found.bytes), {
    headers: { "Content-Type": found.type, "Cache-Control": "public, max-age=31536000, immutable", ETag: `"${found.tag}"` },
  });
});
