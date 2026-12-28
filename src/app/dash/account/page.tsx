import { Account } from "@/dash/Account";
import { me, tokens } from "@/server/session";
import { ALIASES, aliasesOf, sessionsOf } from "@/server/store";

export default async function Page() {
  const user = await me();
  return user && <Account aliases={aliasesOf(user)} sessions={sessionsOf(user, (await tokens())[0])} twoStep={!!user.totp} max={ALIASES} />;
}
