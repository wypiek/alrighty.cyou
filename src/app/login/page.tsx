import { AuthForm } from "@/site/AuthForm";
import { AuthPage } from "@/site/AuthPage";

export const metadata = { title: "Sign in | alrighty.cyou" };
export default function Page() {
  return <AuthPage line={<>Alrighty,<br />you’re<br />back.</>}><AuthForm kind="login" next="/dash" /></AuthPage>;
}
