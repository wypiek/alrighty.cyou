import Link from "next/link";
import { me } from "@/server/session";
import { templates } from "@/server/store";
import { Bar } from "@/site/Brand";
import { Shot } from "@/site/Shot";

export const metadata = { title: "Templates | alrighty.cyou" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const p = await searchParams, q = typeof p.q === "string" ? p.q.slice(0, 40) : "", sort = p.sort === "new" ? "new" : "popular";
  const [rows, user] = [templates(q, sort), await me()];
  return (
    <>
      <Bar signedIn={!!user} />
      <main className="page grid gap-7">
        <h1 className="flared">Looks people shared</h1>
        <form className="flex flex-wrap gap-2.5 max-w-xl"><input className="in !w-auto grow" type="search" name="q" defaultValue={q} placeholder="Name, tag or person" aria-label="Search templates" /><select className="in !w-auto" name="sort" defaultValue={sort} aria-label="Order"><option value="popular">Most used</option><option value="new">Newest</option></select><button className="btn !h-[42px]">Search</button></form>
        {rows.length ? (
          <ul className="tpls">{rows.map((t) => (
            <li key={t.id}><Link className="tpl-shot" href={`/templates/${t.id}`} aria-label={t.name}><Shot doc={t.doc} handle={t.handle} /></Link>
              <p className="mt-2.5"><b>{t.name}</b><span className="block text-sm text-muted-foreground">by <Link className="text-foreground hover:underline" href={`/${t.handle}`}>{t.handle}</Link>, used {t.uses} {t.uses === 1 ? "time" : "times"}{t.tags.length > 0 && <>. {t.tags.map((g) => <Link key={g} className="mr-2 hover:underline" href={`/templates?q=${encodeURIComponent(g)}`}>#{g}</Link>)}</>}</span></p></li>
          ))}</ul>
        ) : <p className="text-muted-foreground">{q ? `Nothing matches “${q}”.` : <>Nobody has shared one yet. <Link className="underline underline-offset-4 text-foreground" href="/dash/templates">Share yours</Link>.</>}</p>}
      </main>
    </>
  );
}
