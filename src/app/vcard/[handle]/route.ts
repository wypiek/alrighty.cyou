import { vcard } from "@/lib/doc";
import { route, store } from "@/lib/server";

export const GET = route(async (_req, ctx: { params: Promise<{ handle: string }> }) => {
  const page = store().publicPage((await ctx.params).handle);
  if (!page || !(page.doc.contact.email || page.doc.contact.phone)) return new Response("Not found", { status: 404 });
  const { handle } = page.user;
  return new Response(vcard(page.doc, `https://alrighty.cyou/${handle}`), {
    headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${handle}.vcf"` },
  });
});
