"use client";

import { useEffect, useRef, useState } from "react";
import { platform } from "@/lib/platforms";
import { call, message } from "@/lib/client";
import type { Stats } from "@/server/store";
import { usePage } from "./context";
import { Seg } from "./ui";

const num = (n: number) => n.toLocaleString("en");
const when = (d: string) => new Date(d + "T00:00Z").toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" });

export function Numbers({ first }: { first: Stats }) {
  const { doc, info, say } = usePage();
  const [span, setSpan] = useState("30");
  const [s, setS] = useState(first);
  const [busy, setBusy] = useState(false);
  const [table, setTable] = useState(false);
  const asked = useRef("30");
  useEffect(() => {
    if (asked.current === span) return;
    asked.current = span;
    setBusy(true);
    call<Stats>("GET", "stats?days=" + span).then((r) => asked.current === span && setS(r), (e) => say("That didn’t load", message(e))).finally(() => setBusy(false));
  }, [span, say]);
  const n = s.days.length, rate = s.views ? (s.clicks / s.views) * 100 : 0;
  const linkName = (id: string) => { const l = doc.links.find((x) => x.id === id); return l ? l.label || platform(l.platform).label : "A link you removed"; };
  return (
    <div className="plain" aria-busy={busy} style={{ opacity: busy ? 0.6 : 1 }}>
      <div className="plain-head">
        <h1 className="flared">Numbers</h1>
        <div><Seg label="" value={span} set={setSpan} options={[["7", "Week"], ["30", "Month"], ["90", "3 months"], ["365", "Year"]]} /></div>
      </div>
      <dl className="tally">
        <Tally k="Views" v={num(s.views)} now={s.views} was={s.prevViews} n={n} hero />
        <Tally k="Link clicks" v={num(s.clicks)} now={s.clicks} was={s.prevClicks} n={n} />
        <Tally k="Clicks per 100 views" v={rate.toFixed(rate && rate < 10 ? 1 : 0)} />
        <Tally k="Views a day" v={num(Math.round((s.views / n) * 10) / 10)} />
        <Tally k="Views ever" v={num(s.total)} />
      </dl>
      <section className="panel">
        <header><h2>Views and clicks</h2>
          <span className="legend"><i style={{ background: "var(--s1)" }} />Views<i style={{ background: "var(--s2)" }} />Clicks</span>
          <button className="btn" data-small onClick={() => setTable(!table)}>{table ? "Show chart" : "Show table"}</button></header>
        {table ? <div className="scroll"><table><thead><tr><th>Day</th><th>Views</th><th>Clicks</th></tr></thead><tbody>{[...s.days].reverse().map((d) => <tr key={d.day}><td>{when(d.day)}</td><td>{num(d.views)}</td><td>{num(d.clicks)}</td></tr>)}</tbody></table></div> : s.views + s.clicks ? <Chart days={s.days} /> : <p className="grp-note">Nothing to draw yet. The first visit will show up here.</p>}
      </section>
      <div className="tops">
        <Top title="Links people click" rows={s.links.map((r) => [linkName(r.key), r.n])} empty="No clicks yet." />
        <Top title="Where they come from" rows={s.refs.map((r) => [r.key === "Direct" ? "Typed in, or from an app" : r.key, r.n])} empty="No visits yet." />
        <Top title="Countries" rows={s.countries.map((r) => [r.key, r.n])} empty="No visits yet." />
        <Top title="Devices" rows={s.devices.map((r) => [r.key, r.n])} empty="No visits yet." />
      </div>
      <p className="grp-note">Each person counts once a day, and your own visits never count. Nobody’s address is kept. Share <b>alrighty.cyou/{info.handle}</b> to get this moving.</p>
    </div>
  );
}

function Tally({ k, v, now, was, n, hero }: { k: string; v: string; now?: number; was?: number; n?: number; hero?: boolean }) {
  const d = now !== undefined && was ? Math.round(((now - was) / was) * 100) : null;
  return <div data-hero={hero || undefined}><dt>{k}</dt><dd>{v}</dd>{d !== null && <small data-up={d >= 0 || undefined}>{d >= 0 ? "Up" : "Down"} {Math.abs(d)}% on the {n} days before</small>}</div>;
}
function Top({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="panel"><header><h2>{title}</h2></header>
      {rows.length ? <ul className="top">{rows.slice(0, 8).map(([k, n]) => <li key={k}><span>{k}</span><b>{num(n)}</b><i style={{ width: `${(n / max) * 100}%` }} /></li>)}</ul> : <p className="grp-note">{empty}</p>}
    </section>
  );
}

const H = 240, PAD = { t: 14, r: 12, b: 26, l: 44 };
function nice(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max / 4));
  return [1, 2, 2.5, 5, 10].map((m) => m * p * 4).find((x) => x >= max && Number.isInteger(x / 4)) ?? Math.ceil(max / 4) * 4;
}
function Chart({ days }: { days: Stats["days"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const top = nice(Math.max(...days.map((d) => Math.max(d.views, d.clicks))));
  const x = (i: number) => PAD.l + (i / Math.max(1, days.length - 1)) * (w - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / top) * (H - PAD.t - PAD.b);
  const line = (k: "views" | "clicks") => days.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join("");
  const step = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(w / 110))));
  const d = at === null ? null : days[at];
  const find = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); setAt(Math.max(0, Math.min(days.length - 1, Math.round(((e.clientX - b.left - PAD.l) / (w - PAD.l - PAD.r)) * (days.length - 1))))); };
  return (
    <div ref={box} className="chart" tabIndex={0} role="img" aria-label={`Views and clicks over ${days.length} days. Use the arrow keys to read each day, or show the table.`}
      onPointerMove={find} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
      onKeyDown={(e) => { const k = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (k) { e.preventDefault(); setAt((i) => Math.max(0, Math.min(days.length - 1, (i ?? days.length) + k))); } }}>
      <svg width={w} height={H} aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={PAD.l} x2={w - PAD.r} y1={y((top / 4) * i)} y2={y((top / 4) * i)} stroke="var(--border)" /><text x={PAD.l - 10} y={y((top / 4) * i) + 4} textAnchor="end">{top >= 10000 ? `${(top / 4) * i / 1000}K` : num((top / 4) * i)}</text></g>)}
        {days.map((v, i) => (days.length - 1 - i) % step === 0 && x(i) > PAD.l + 20 && <text key={v.day} x={Math.min(x(i), w - 22)} y={H - 5} textAnchor="middle">{when(v.day)}</text>)}
        <path d={`${line("views")}L${x(days.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--s1)" opacity=".12" />
        <path d={line("views")} fill="none" stroke="var(--s1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line("clicks")} fill="none" stroke="var(--s2)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {d && at !== null && <g><line x1={x(at)} x2={x(at)} y1={PAD.t} y2={H - PAD.b} stroke="var(--muted-foreground)" />{(["views", "clicks"] as const).map((k, i) => <circle key={k} cx={x(at)} cy={y(d[k])} r="4.500" fill={`var(--s${i + 1})`} stroke="var(--card)" strokeWidth="2" />)}</g>}
      </svg>
      {d && at !== null && <div className="chart-tip" style={{ left: Math.max(66, Math.min(w - 66, x(at))) }}><span>{when(d.day)}</span><span><i style={{ background: "var(--s1)" }} /><b>{num(d.views)}</b> views</span><span><i style={{ background: "var(--s2)" }} /><b>{num(d.clicks)}</b> clicks</span></div>}
    </div>
  );
}
