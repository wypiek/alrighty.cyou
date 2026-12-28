import { AuthForm } from "@/site/AuthForm";
import { Site } from "@/site/Brand";

export const metadata = { title: "Get your page | alrighty.cyou" };
export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string }> }) {
  const { name } = await searchParams;
  return <Site nav={<></>}><AuthForm kind="signup" name={typeof name === "string" ? name.slice(0, 24) : ""} /></Site>;
}
