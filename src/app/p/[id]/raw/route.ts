import { pasteById } from "@/server/store";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const p = pasteById((await params).id);
  return new Response(p?.body ?? "Not found", { status: p ? 200 : 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}
