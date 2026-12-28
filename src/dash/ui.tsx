"use client";

import { GripVertical, Trash2, Upload as UploadIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Select } from "@/components/liquikit/select";
import { Slider } from "@/components/liquikit/slider";
import { Switch } from "@/components/liquikit/switch";
import { SegmentedControl } from "@/components/liquikit/segmented-control";
import { upload } from "@/lib/client";
import { usePage } from "./context";

export const Group = ({ title, note, children, action }: { title: string; note?: ReactNode; children: ReactNode; action?: ReactNode }) => (
  <section className="grp">
    <header><h2>{title}</h2>{action}</header>
    {note && <p className="grp-note">{note}</p>}
    <div className="grp-body">{children}</div>
  </section>
);
export const Two = ({ children }: { children: ReactNode }) => <div className="two">{children}</div>;
export const Field = ({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) => (
  <label className="fld"><span>{label}</span>{children}{note && <small>{note}</small>}</label>
);
export function Text({ label, value, set, max, hint, note, area, type }: { label: string; value: string; set: (v: string) => void; max?: number; hint?: string; note?: ReactNode; area?: number; type?: string }) {
  const p = { className: "in", value, maxLength: max, placeholder: hint, onChange: (e: { target: { value: string } }) => set(e.target.value) };
  return <Field label={label} note={note}>{area ? <textarea {...p} rows={area} /> : <input {...p} type={type} />}</Field>;
}
export function Toggle({ label, note, on, set }: { label: string; note?: string; on: boolean; set: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="row">
      <span><span id={id}>{label}</span>{note && <small>{note}</small>}</span>
      <Switch aria-labelledby={id} checked={on} onCheckedChange={(v) => set(v)} />
    </div>
  );
}
export function Range({ label, value, set, min = 0, max = 100, step = 1, unit = "" }: { label: string; value: number; set: (v: number) => void; min?: number; max?: number; step?: number; unit?: string }) {
  return (
    <div className="rng">
      <span>{label}</span><output>{value}{unit}</output>
      <Slider aria-label={label} value={value} min={min} max={max} step={step} onValueChange={(v) => set(v)} thumbHeight={20} trackHeight={5} />
    </div>
  );
}
export function Color({ label, value, set, clear }: { label: string; value: string; set: (v: string) => void; clear?: boolean }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="clr">
      <span>{label}</span>
      <div>
        <label className="swatch" style={{ "--c": value || "transparent" } as CSSProperties}><input type="color" value={value || "#ffffff"} onChange={(e) => set(e.target.value)} aria-label={label} /></label>
        <input className="in" value={text} placeholder="Automatic" spellCheck={false} aria-label={`${label}, hex code`} maxLength={7}
          onChange={(e) => { const v = e.target.value; setText(v); const h = v.startsWith("#") ? v : "#" + v; if (/^#[0-9a-f]{6}$/i.test(h)) set(h.toLowerCase()); else if (!v && clear) set(""); }}
          onBlur={() => setText(value)} />
      </div>
    </div>
  );
}
type Opt = readonly [string, string];
export function Pick({ label, value, set, options, note }: { label: string; value: string; set: (v: string) => void; options: readonly Opt[]; note?: ReactNode }) {
  return (
    <div className="fld">
      <span>{label}</span>
      <Select.Root value={value} onValueChange={(v) => v !== null && set(String(v))} items={options.map(([v, l]) => ({ value: v, label: l }))}>
        <Select.Trigger block aria-label={label} className="pick" />
        <Select.Popup className="pick-pop">{options.map(([v, l]) => <Select.Item key={v} value={v}>{l}</Select.Item>)}</Select.Popup>
      </Select.Root>
      {note && <small>{note}</small>}
    </div>
  );
}
export function Seg({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: readonly Opt[] }) {
  return <div className="fld"><span>{label}</span><SegmentedControl aria-label={label} value={value} onValueChange={(v) => set(v)} options={options.map(([v, l]) => ({ value: v, label: l }))} height={38} /></div>;
}
/** Every choice in view at once, for things people want to flick through. */
export function Tiles({ label, value, set, options, render }: { label: string; value: string; set: (v: string) => void; options: readonly Opt[]; render?: (v: string, l: string) => ReactNode }) {
  const name = useId();
  return (
    <fieldset className="tiles" data-rich={render ? "" : undefined}>
      <legend>{label}</legend>
      {options.map(([v, l]) => <label key={v} data-on={v === value || undefined}><input type="radio" name={name} checked={v === value} onChange={() => set(v)} />{render ? render(v, l) : l}</label>)}
    </fieldset>
  );
}

const ACCEPT: Record<string, string> = {
  background: "image/png,image/jpeg,image/gif,image/webp,image/avif,video/mp4,video/webm", image: "image/png,image/jpeg,image/gif,image/webp,image/avif",
  audio: "audio/*", cursor: ".cur,image/png,image/gif,image/webp", font: ".ttf,.otf,.woff,.woff2", favicon: ".ico,image/png,image/gif,image/webp",
  host: "image/*,video/mp4,video/webm,audio/*",
};
export function File({ label, value, set, slot, note, before, small }: { label: string; value: string; set: (url: string) => void; slot: string; note?: string; before?: (f: globalThis.File) => Promise<Blob | null>; small?: boolean }) {
  const { attempt } = usePage();
  const input = useRef<HTMLInputElement>(null);
  const [part, setPart] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const take = (f?: globalThis.File) => f && attempt(async () => {
    const blob = before ? await before(f) : f;
    if (!blob) return;
    setPart(0);
    try { set((await upload(blob, f.name, slot, "", setPart)).url); } finally { setPart(null); }
  });
  const video = /\.(mp4|webm)$/.test(value), pic = /\.(png|jpg|gif|webp|avif|ico|cur)$/.test(value);
  return (
    <div className="upl" data-small={small || undefined} data-over={over || undefined}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
      <input ref={input} type="file" hidden accept={ACCEPT[slot]} onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" className="upl-view" onClick={() => input.current?.click()} aria-label={`${value ? "Replace" : "Upload"} ${label.toLowerCase()}`}>
        {part !== null ? <span className="upl-bar"><i style={{ width: `${part * 100}%` }} /></span> : video ? <video src={value} muted /> : pic ? <img src={value} alt="" /> : <UploadIcon size={18} />}
      </button>
      <div>
        <b>{label}</b>
        <small>{part !== null ? `Uploading, ${Math.round(part * 100)}%` : note}</small>
      </div>
      {value && part === null && <button type="button" className="icon-btn" onClick={() => set("")} aria-label={`Remove ${label.toLowerCase()}`}><Trash2 size={16} /></button>}
    </div>
  );
}

/** A list that can be put in order by dragging the handle, or with the arrow keys while it has focus. */
export function Sortable<T extends { id: string }>({ items, set, children, label }: { items: T[]; set: (v: T[]) => void; children: (item: T, handle: ReactNode) => ReactNode; label: (t: T) => string }) {
  const [drag, setDrag] = useState<string | null>(null);
  const box = useRef<HTMLUListElement>(null);
  const live = useRef(items);
  live.current = items;
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...live.current];
    next.splice(to, 0, ...next.splice(from, 1));
    set(next);
  };
  const start = (e: React.PointerEvent, id: string) => {
    e.preventDefault();
    setDrag(id);
    const onMove = (ev: PointerEvent) => {
      const rows = [...(box.current?.children ?? [])] as HTMLElement[];
      const from = live.current.findIndex((x) => x.id === id);
      const to = rows.findIndex((r) => { const b = r.getBoundingClientRect(); return ev.clientY >= b.top && ev.clientY <= b.bottom; });
      if (to < 0 || to === from) return;
      const b = rows[to].getBoundingClientRect();
      // Wait for the pointer to pass the middle, so rows of different heights don't flap.
      if ((to > from && ev.clientY > b.top + b.height / 2) || (to < from && ev.clientY < b.top + b.height / 2)) move(from, to);
    };
    const end = () => { setDrag(null); removeEventListener("pointermove", onMove); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  };
  return (
    <ul ref={box} className="srt">
      {items.map((t, i) => (
        <li key={t.id} data-drag={drag === t.id || undefined}>
          {children(t, (
            <button type="button" className="grip" aria-label={`Move ${label(t)}. Use the arrow keys.`} onPointerDown={(e) => start(e, t.id)}
              onKeyDown={(e) => { const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0; if (d) { e.preventDefault(); move(i, i + d); } }}><GripVertical size={17} /></button>
          ))}
        </li>
      ))}
    </ul>
  );
}
