import { Pastes } from "@/dash/Pastes";
import { me } from "@/server/session";
import { pastesOf } from "@/server/store";

export default async function Page() {
  const user = await me();
  return user && <Pastes pastes={pastesOf(user)} />;
}
