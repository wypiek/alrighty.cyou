import { bytes, requireUser, route, store } from "@/lib/server";

export const PUT = route(async (req) => {
  const user = await requireUser();
  return { avatar: store().setAvatar(user.id, await bytes(req, 700_000)) };
});
export const DELETE = route(async () => {
  store().setAvatar((await requireUser()).id, null);
});
