"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";
import type { Template } from "@/server/store";
import { Shot } from "@/site/Shot";
import { usePage } from "./context";
import { Group, Seg, Text, Two } from "./ui";

const WHO = [["public", "Everyone"], ["unlisted", "With the link"], ["private", "Only me"]] as const;
export function Templates({ mine, recent }: { mine: Template[]; recent: Template[] }) {
  const { attempt, say, dirty } = usePage();
  const router = useRouter();
  const blank = { id: "", name: "", tags: "", visibility: "public" };
  const [form, setForm] = useState(blank);
  const send = () => attempt(async () => {
    const body = { name: form.name, visibility: form.visibility, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean) };
    await (form.id ? call("PATCH", "template/" + form.id, body) : call("POST", "template", body));
    say(form.id ? "Template updated" : "Template saved");
    setForm(blank);
    router.refresh();
  });
  return (
    <div className="plain">
      <div className="plain-head"><h1 className="flared">Templates</h1><Link href="/templates" className="btn">See what people shared</Link></div>
      <Group title={form.id ? "Edit template" : "Share your look"} note="A template copies your colours, layout, fonts, effects, background and music. Your name, links and bio stay yours.">
        <Two><Text label="Name" value={form.name} set={(v) => setForm({ ...form, name: v })} max={40} /><Text label="Tags" value={form.tags} set={(v) => setForm({ ...form, tags: v })} hint="dark, rain, minimal" note="Up to five, with commas between" /></Two>
        <Seg label="Who can use it" value={form.visibility} set={(v) => setForm({ ...form, visibility: v })} options={WHO} />
        {dirty && !form.id && <p className="grp-note">You have changes that aren’t saved. The template uses your last saved page.</p>}
        <div className="flex gap-2"><button className="btn" data-main disabled={!form.name.trim()} onClick={() => void send()}>{form.id ? "Save changes" : "Make template"}</button>{form.id && <button className="btn" onClick={() => setForm(blank)}>Cancel</button>}</div>
      </Group>
      {mine.length > 0 && (
        <><h2 className="sub">Yours</h2><ul className="tpls">{mine.map((t) => (
          <li key={t.id}><Link className="tpl-shot" href={`/templates/${t.id}`} aria-label={t.name}><Shot doc={t.doc} handle={t.handle} /></Link>
            <div className="tpl-line"><span><b>{t.name}</b><small>{WHO.find((w) => w[0] === t.visibility)![1]}, used {t.uses} {t.uses === 1 ? "time" : "times"}</small></span>
              <button className="btn" data-small onClick={() => { setForm({ id: t.id, name: t.name, tags: t.tags.join(", "), visibility: t.visibility }); scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
              <button className="btn" data-small data-bad onClick={() => confirm(`Delete ${t.name}? Pages already using it won’t change.`) && void attempt(async () => { await call("DELETE", "template/" + t.id); router.refresh(); })}>Delete</button></div></li>
        ))}</ul></>
      )}
      {recent.length > 0 && <><h2 className="sub">Used lately</h2><ul className="tpls">{recent.map((t) => <li key={t.id}><Link className="tpl-shot" href={`/templates/${t.id}`} aria-label={t.name}><Shot doc={t.doc} handle={t.handle} /></Link><div className="tpl-line"><span><b>{t.name}</b><small>by {t.handle}</small></span></div></li>)}</ul></>}
    </div>
  );
}
