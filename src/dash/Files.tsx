"use client";

import { Copy, FolderInput, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { call, upload } from "@/lib/client";
import type { Embed, FileRow } from "@/server/store";
import { usePage } from "./context";
import { Color, Group, Text } from "./ui";

const mb = (n: number) => (n >= 1073741824 ? `${+(n / 1073741824).toFixed(1)} GB` : n >= 1048576 ? `${+(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

export function Files({ files, embed: first, used, quota, hasKey }: { files: FileRow[]; embed: Embed; used: number; quota: number; hasKey: boolean }) {
  const { say, attempt } = usePage();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [folder, setFolder] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [over, setOver] = useState(false);
  const [embed, setEmbed] = useState(first);
  const [key, setKey] = useState("");
  const folders = [...new Set(files.map((f) => f.folder).filter(Boolean))].sort();
  const shown = files.filter((f) => (!folder || f.folder === folder) && f.name.toLowerCase().includes(q.toLowerCase()));
  const take = (list: FileList | null) => list && attempt(async () => {
    const all = [...list];
    try {
      for (const [i, f] of all.entries()) await upload(f, f.name, "host", folder, (p) => setBusy(`${f.name}, ${Math.round(p * 100)}%${all.length > 1 ? ` (${i + 1} of ${all.length})` : ""}`));
    } finally { setBusy(""); router.refresh(); }
  });
  const copy = (f: FileRow) => navigator.clipboard?.writeText(`${location.origin}/i/${f.id}`).then(() => say("Link copied"));
  const sharex = () => {
    const cfg = { Version: "15.0.0", Name: "alrighty.cyou", DestinationType: "ImageUploader, FileUploader", RequestMethod: "POST", RequestURL: `${location.origin}/api/upload`, Headers: { Authorization: `Bearer ${key}` }, Body: "MultipartFormData", FileFormName: "file", URL: "{json:url}", ErrorMessage: "{json:error}" };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" }));
    a.download = "alrighty.sxcu";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="plain">
      <div className="plain-head"><h1 className="flared">Files</h1><button className="btn" data-main onClick={() => input.current?.click()}><Upload size={16} />Upload</button></div>
      <input ref={input} type="file" multiple hidden accept="image/*,video/mp4,video/webm,audio/*" onChange={(e) => { void take(e.target.files); e.target.value = ""; }} />
      <p className="grp-note">Images, videos and sounds with a link you can paste anywhere. You’ve used {mb(used)} of {mb(quota)}.</p>
      <div className="tools">
        <input className="in" type="search" placeholder="Search by name" aria-label="Search files" value={q} onChange={(e) => setQ(e.target.value)} />
        {folders.length > 0 && <select className="in" aria-label="Folder" value={folder} onChange={(e) => setFolder(e.target.value)}><option value="">All folders</option>{folders.map((f) => <option key={f}>{f}</option>)}</select>}
      </div>
      <div className="drop" data-over={over || undefined} data-empty={!shown.length || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files); }}>
        {busy && <p role="status">Uploading {busy}</p>}
        {!shown.length && !busy && <p>{files.length ? "No files match that." : "Drop files here to upload them."}</p>}
        {shown.map((f) => (
          <figure key={f.id}>
            <a href={`/i/${f.id}`} target="_blank" aria-label={`Open ${f.name}`}>{f.mime.startsWith("image/") ? <img src={`/u/${f.id}.${f.ext}`} alt="" loading="lazy" /> : f.mime.startsWith("video/") ? <video src={`/u/${f.id}.${f.ext}`} muted preload="metadata" /> : <span>{f.ext}</span>}</a>
            <figcaption><b title={f.name}>{f.name}</b><small>{mb(f.size)}, {f.views} {f.views === 1 ? "view" : "views"}{f.folder && `, ${f.folder}`}</small></figcaption>
            <div>
              <button className="icon-btn" aria-label={`Copy the link to ${f.name}`} onClick={() => copy(f)}><Copy size={15} /></button>
              <button className="icon-btn" aria-label={`Put ${f.name} in a folder`} onClick={() => { const to = prompt("Folder name. Leave it empty for none.", f.folder); if (to !== null) void attempt(async () => { await call("PATCH", "file/" + f.id, { folder: to, name: f.name }); router.refresh(); }); }}><FolderInput size={15} /></button>
              <button className="icon-btn" aria-label={`Delete ${f.name}`} onClick={() => confirm(`Delete ${f.name}? Its link will stop working.`) && void attempt(async () => { await call("DELETE", "file/" + f.id); router.refresh(); })}><Trash2 size={15} /></button>
            </div>
          </figure>
        ))}
      </div>
      <div className="halves">
        <Group title="How your links look" note="Shown when a file link is pasted into Discord and other apps. You can use {name}, {size} and {user}.">
          <Text label="Title" value={embed.title} set={(v) => setEmbed({ ...embed, title: v })} hint="{name}" max={100} />
          <Text label="Description" value={embed.description} set={(v) => setEmbed({ ...embed, description: v })} hint="{size}, uploaded by {user}" max={200} />
          <Color label="Colour" value={embed.color} set={(v) => setEmbed({ ...embed, color: v })} />
          <button className="btn justify-self-start" onClick={() => void attempt(async () => { await call("PUT", "embed", embed); say("Saved"); })}>Save</button>
        </Group>
        <Group title="Upload from other apps" note="ShareX, and anything else that can send a file, can upload straight here with a key.">
          {key ? <><code className="in block !h-auto py-2 break-all">{key}</code><p className="grp-note">Copy it now. It won’t be shown again.</p><button className="btn justify-self-start" onClick={sharex}>Download ShareX setup</button></>
            : <button className="btn justify-self-start" onClick={() => (!hasKey || confirm("Your old key will stop working. Make a new one?")) && void attempt(async () => setKey((await call<{ key: string }>("POST", "key")).key))}>{hasKey ? "Make a new key" : "Make a key"}</button>}
        </Group>
      </div>
    </div>
  );
}
