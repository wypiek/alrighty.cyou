import { Files } from "@/dash/Files";
import { me } from "@/server/session";
import { embedOf, filesOf, storage } from "@/server/store";

export default async function Page() {
  const user = await me();
  return user && <Files files={filesOf(user)} embed={embedOf(user)} {...storage(user)} hasKey={!!user.api} />;
}
