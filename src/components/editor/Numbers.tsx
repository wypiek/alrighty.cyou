"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Block } from "@/lib/doc";
import type { Stats } from "@/lib/store";
import { Key } from "../keys";

const n = (x: number, one: string) => `${x.toLocaleString()} ${x === 1 ? one : `${one}s`}`;
const nice = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

export function Numbers({ blocks }: { blocks: Block[] }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string>();
  const [over, setOver] = useState<number | null>(null);
  const load = () => { setError(undefined); api<Stats>("stats").then(setStats, (e) => setError(e.message)); };
  useEffect(load, []);

  if (error) return <section className="stack"><p className="note note-bad" role="alert">{error}</p><div><Key small onClick={load}>Try again</Key></div></section>;
  if (!stats) return <section className="stack"><p className="note">Counting</p></section>;

  const views = stats.days.reduce((a, d) => a + d.views, 0);
  const clicks = stats.days.reduce((a, d) => a + d.clicks, 0);
  if (!views && !clicks) return <section className="stack"><h2>No visitors yet</h2><p className="note">Put your link in your bio and check back. Your own visits aren't counted.</p></section>;

  const top = Math.max(1, ...stats.days.map((d) => d.views));
  const links = blocks.filter((b) => b.type === "link").map((b) => ({ id: b.id, title: b.title, n: stats.links[b.id] ?? 0 })).sort((a, b) => b.n - a.n);
  const most = Math.max(1, ...links.map((l) => l.n));
  const shown = over === null ? null : stats.days[over];

  return (
    <section className="stack">
      <h2>Last 30 days</h2>
      <p className="figures"><span><b>{views.toLocaleString()}</b> {views === 1 ? "view" : "views"}</span> <span><b>{clicks.toLocaleString()}</b> {clicks === 1 ? "press" : "presses"}</span></p>
      <div>
        <p className="chart-says">{shown ? `${nice(shown.day)}: ${n(shown.views, "view")}, ${shown.clicks} pressed` : `Views per day, busiest day ${top.toLocaleString()}`}</p>
        <div className="chart" aria-hidden onPointerLeave={() => setOver(null)}>
          {stats.days.map((d, i) => (
            <span key={d.day} data-on={i === over || undefined} onPointerEnter={() => setOver(i)} onPointerDown={() => setOver(i)}>
              <i style={{ height: d.views ? `max(4px, ${(d.views / top) * 100}%)` : 0 }} />
            </span>
          ))}
        </div>
        <p className="chart-ends" aria-hidden><span>{nice(stats.days[0].day)}</span><span>Today</span></p>
        <details>
          <summary>Show as a table</summary>
          <table>
            <thead><tr><th>Day</th><th>Views</th><th>Presses</th></tr></thead>
            <tbody>{stats.days.toReversed().map((d) => <tr key={d.day}><td>{nice(d.day)}</td><td>{d.views}</td><td>{d.clicks}</td></tr>)}</tbody>
          </table>
        </details>
      </div>
      <h2>Presses per link</h2>
      <ul className="bars">
        {links.map((l) => <li key={l.id}><span>{l.title}</span><b>{l.n}</b><i style={{ width: `${(l.n / most) * 100}%` }} /></li>)}
      </ul>
      {stats.referrers.length > 0 && (
        <>
          <h2>Where people came from</h2>
          <ul className="bars">{stats.referrers.map((r) => <li key={r.host}><span>{r.host}</span><b>{r.n}</b><i style={{ width: `${(r.n / stats.referrers[0].n) * 100}%` }} /></li>)}</ul>
        </>
      )}
      <p className="note">Days run midnight to midnight UTC.</p>
    </section>
  );
}
