import { AuthForm } from "@/site/AuthForm";

export const metadata = { title: "Get back in | alrighty.cyou" };
export default function Page() {
  return <AuthForm kind="recover" next="/dash" />;
}
