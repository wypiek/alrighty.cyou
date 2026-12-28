import { Numbers } from "@/dash/Numbers";
import { me } from "@/server/session";
import { stats } from "@/server/store";

export default async function Page() {
  const user = await me();
  return user && <Numbers first={stats(user, 30)} />;
}
