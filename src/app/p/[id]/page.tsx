import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pasteById, seenPaste, userById } from "@/server/store";
import { Brand } from "@/site/Brand";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = pasteById((await params).id);
  return p ? { title: p.title || "Untitled paste", description: p.body.slice(0, 160), robots: { index: false } } : {};
}
export default async function Page({ params }: P) {
  const p = pasteById((await params).id), user = p && userById(p.user);
  if (!p || !user) notFound();
  seenPaste(p.id);
  return (
    <>
      <header className="bar"><Brand /><a className="btn ml-auto" href={`/p/${p.id}/raw`}>Plain text</a></header>
      <main className="page !pt-6">
        <h1 className="flared !text-[40px] mb-1">{p.title || "Untitled"}</h1>
        <p className="text-muted-foreground mb-6">by <a className="text-foreground underline underline-offset-4" href={`/${user.handle}`}>{user.handle}</a>, {new Date(p.updated).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" })}</p>
        <div className="overflow-x-auto rounded-2xl bg-card p-5 font-mono text-[14px] leading-[1.65]">
          <ol className="w-max min-w-full">{p.body.split("\n").map((l, i) => <li key={i} className="flex"><span className="w-10 shrink-0 select-none pr-4 text-right text-muted-foreground/70">{i + 1}</span><span className="whitespace-pre">{l || " "}</span></li>)}</ol>
        </div>
      </main>
    </>
  );
}
