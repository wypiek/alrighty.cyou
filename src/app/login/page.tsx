import { AuthForm } from "@/site/AuthForm";

export const metadata = { title: "Sign in | alrighty.cyou" };
export default function Page() {
  return <AuthForm kind="login" next="/dash" />;
}
