import { AuthForm } from "@/site/AuthForm";
import { Site } from "@/site/Brand";

export const metadata = { title: "Get back in | alrighty.cyou" };
export default function Page() {
  return <Site nav={<></>}><AuthForm kind="recover" next="/dash" /></Site>;
}
