import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { MAX_ACCOUNTS, SESSION_DAYS, sessionUser, type User } from "./store.ts";

// One cookie holds up to three session tokens. The first is the account in use.
const NAME = "alrighty";
export async function tokens(): Promise<string[]> {
  return ((await cookies()).get(NAME)?.value ?? "").split("~").filter((t) => /^[\w-]{32}$/.test(t)).slice(0, MAX_ACCOUNTS);
}
export async function setTokens(list: string[]) {
  const jar = await cookies();
  if (!list.length) return void jar.delete(NAME);
  jar.set(NAME, list.slice(0, MAX_ACCOUNTS).join("~"), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
    secure: process.env.NODE_ENV === "production" && !process.env.ALRIGHTY_INSECURE_COOKIE,
  });
}
export const me = cache(async (): Promise<User | null> => {
  const [t] = await tokens();
  return t ? sessionUser(t) : null;
});
