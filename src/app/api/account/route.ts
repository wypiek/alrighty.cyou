import { body, limit, requireUser, route, signOut, store } from "@/lib/server";

/** Everything stored about the signed-in person, as a download. */
export const GET = route(async () => {
  const user = await requireUser();
  const { doc } = store().page(user.id);
  return Response.json(
    { handle: user.handle, page: doc, stats: store().stats(user.id, 365) },
    { headers: { "Content-Disposition": `attachment; filename="alrighty-${user.handle}.json"` } },
  );
});

export const DELETE = route(async (req) => {
  limit(req, "delete", 10, 15);
  const user = await requireUser();
  await store().deleteAccount(user, (await body(req, 5000)).password);
  await signOut();
});
