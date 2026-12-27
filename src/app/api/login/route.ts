import { body, limit, route, signIn, store } from "@/lib/server";

export const POST = route(async (req) => {
  limit(req, "login", 15, 15);
  const { handle, password } = await body(req, 5000);
  const user = await store().login(handle, password);
  await signIn(user);
  return { handle: user.handle };
});
