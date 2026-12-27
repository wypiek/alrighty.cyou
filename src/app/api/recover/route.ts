import { body, limit, route, signIn, store } from "@/lib/server";

export const POST = route(async (req) => {
  limit(req, "recover", 10, 60);
  const { handle, code, password } = await body(req, 5000);
  const { user, recovery } = await store().recover(handle, code, password);
  await signIn(user);
  return { handle: user.handle, recovery };
});
