import { AuthForm } from "@/site/AuthForm";
import { AuthPage } from "@/site/AuthPage";

export const metadata = { title: "Get back in | alrighty.cyou" };
export default function Page() {
  return <AuthPage line={<>Alrighty,<br />no harm<br />done.</>}><AuthForm kind="recover" next="/dash" /></AuthPage>;
}
