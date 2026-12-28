import { Templates } from "@/dash/Templates";
import { me } from "@/server/session";
import { recentTemplates, templatesOf } from "@/server/store";

export default async function Page() {
  const user = await me();
  return user && <Templates mine={templatesOf(user)} recent={recentTemplates(user)} />;
}
