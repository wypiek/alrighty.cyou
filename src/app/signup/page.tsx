import { AuthForm } from "@/site/AuthForm";
import { AuthPage } from "@/site/AuthPage";

export const metadata = { title: "Get your page | alrighty.cyou" };
export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string }> }) {
  const { name } = await searchParams;
  return <AuthPage line={<>Alrighty,<br />let’s set<br />you up.</>}><AuthForm kind="signup" name={typeof name === "string" ? name.slice(0, 24) : ""} /></AuthPage>;
}
