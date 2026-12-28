import { notFound } from "next/navigation";
import { me } from "@/server/session";
import { templateById } from "@/server/store";
import { TemplateView } from "@/site/TemplateView";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P) {
  const t = templateById((await params).id, await me());
  return { title: t ? `${t.name} by ${t.handle} | alrighty.cyou` : "Gone | alrighty.cyou", robots: t?.visibility === "public" ? undefined : { index: false } };
}
export default async function Page({ params }: P) {
  const user = await me();
  const t = templateById((await params).id, user);
  if (!t) notFound();
  return <TemplateView t={t} signedIn={!!user} />;
}
