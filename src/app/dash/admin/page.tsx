import { notFound } from "next/navigation";
import { Admin } from "@/dash/Admin";
import { isAdmin, log, people, totals } from "@/server/admin";
import { me } from "@/server/session";

export default async function Page() {
  const user = await me();
  if (!user || !isAdmin(user)) notFound();
  return <Admin first={people()} log={log()} totals={totals()} safe={!!user.totp} me={{ id: user.id, owner: !!user.owner }} />;
}
