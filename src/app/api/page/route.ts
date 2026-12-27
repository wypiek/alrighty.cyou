import { body, Refused, requireUser, route, store } from "@/lib/server";

export const GET = route(async () => store().page((await requireUser()).id));

export const PUT = route(async (req) => {
  const user = await requireUser();
  const { doc, version } = await body(req);
  if (!Number.isSafeInteger(version)) throw new Refused(400, "Missing version.");
  const saved = store().savePage(user.id, doc, version);
  if (!saved) throw new Refused(409, "This page was changed in another tab. Reload to see the latest.");
  return saved;
});
