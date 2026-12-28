import { AuthForm } from "@/site/AuthForm";
import { Site } from "@/site/Brand";

export const metadata = { title: "Sign in | alrighty.cyou" };
export default function Page() {
  return <Site nav={<></>}><AuthForm kind="login" next="/dash" /></Site>;
}
