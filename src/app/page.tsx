import { Landing } from "@/site/Landing";
import { me } from "@/server/session";

export default async function Page() {
  return <Landing signedIn={!!(await me())} />;
}
