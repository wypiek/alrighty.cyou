import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { Brand } from "@/components/Brand";
import { currentUser } from "@/lib/server";

export const metadata: Metadata = { title: "Make your page · alrighty" };

export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string | string[] }> }) {
  if (await currentUser()) redirect("/edit");
  const { name } = await searchParams;
  return (
    <div className="site">
      <header className="site-bar"><Brand /></header>
      <main><AuthForm mode="signup" name={typeof name === "string" ? name.slice(0, 30) : ""} /></main>
    </div>
  );
}
