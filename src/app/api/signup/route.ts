import { body, limit, route, signIn, store } from "@/lib/server";

export const POST = route(async (req) => {
  limit(req, "signup", 10, 60);
  const { handle, password } = await body(req, 5000);
  const { user, recovery } = await store().signup(handle, password);
  await signIn(user);
  return { handle: user.handle, recovery };
});
