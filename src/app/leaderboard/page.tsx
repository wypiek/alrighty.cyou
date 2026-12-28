import { me } from "@/server/session";
import { leaderboard } from "@/server/store";
import { Bar } from "@/site/Brand";

export const metadata = { title: "Leaderboard | alrighty.cyou" };
export default async function Page() {
  const rows = leaderboard();
  return (
    <>
      <Bar signedIn={!!(await me())} />
      <main className="page">
        <h1 className="flared">Most looked at</h1>
        {rows.length ? (
          <ol className="rankings">
            {rows.map((r, i) => (
              <li key={r.handle}><a href={`/${r.handle}`}>
                <span className="text-muted-foreground tabular-nums text-right">{i + 1}</span>
                <span className="face" style={{ background: r.accent }}>{r.avatar ? <img src={r.avatar} alt="" className="size-full object-cover" /> : [...r.name][0]?.toUpperCase()}</span>
                <span className="min-w-0"><b className="block truncate">{r.name}</b><span className="text-muted-foreground text-sm">@{r.handle}</span></span>
                <span className="tabular-nums">{r.views.toLocaleString("en")} {r.views === 1 ? "view" : "views"}</span>
              </a></li>
            ))}
          </ol>
        ) : <p className="mt-6 text-muted-foreground">Nobody has any views yet. The first page to get one takes the top spot.</p>}
      </main>
    </>
  );
}
