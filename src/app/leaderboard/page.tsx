import { me } from "@/server/session";
import { leaderboard } from "@/server/store";
import { Site } from "@/site/Brand";

export const metadata = { title: "Leaderboard | alrighty.cyou" };
export default async function Page() {
  const rows = leaderboard();
  return (
    <Site signedIn={!!(await me())}>
      <main className="page">
        <h1 className="big">Most looked at</h1>
        {rows.length ? (
          <ol className="rankings">
            {rows.map((r, i) => (
              <li key={r.handle}><a className="btn" href={`/${r.handle}`}>
                <span className="tabular-nums text-right">{i + 1}</span>
                <span className="face" style={{ background: r.accent }}>{r.avatar ? <img src={r.avatar} alt="" className="size-full object-cover" /> : [...r.name][0]?.toUpperCase()}</span>
                <span className="min-w-0"><b className="block truncate">{r.name}</b><small>@{r.handle}</small></span>
                <span className="tabular-nums">{r.views.toLocaleString("en")} {r.views === 1 ? "view" : "views"}</span>
              </a></li>
            ))}
          </ol>
        ) : <p className="mt-6">Nobody has any views yet. The first page to get one takes the top spot.</p>}
      </main>
    </Site>
  );
}
