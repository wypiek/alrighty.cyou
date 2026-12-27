"use client";
import { Reorder, useDragControls } from "motion/react";
import { useState } from "react";
import { titleFor } from "@/lib/client";
import { isLive, LIMITS, parseUrl, prettyUrl, type Block, type LinkBlock } from "@/lib/doc";
import { Field, Key, KeySwitch } from "../keys";
import type { Patch } from "./Editor";

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
const NAMES = { link: "link", heading: "heading", text: "text" };

type Shared = { now: number; errorAt: (f: string) => string | undefined; patch: Patch; onRemove: (b: Block, i: number) => void };

export function Links({ blocks, ...shared }: Shared & { blocks: Block[] }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string>();
  const { patch } = shared;
  const full = blocks.length >= LIMITS.blocks;
  const add = (block: Block) => patch((d) => ({ blocks: [...d.blocks, block] }));

  function addLink(e: React.FormEvent) {
    e.preventDefault();
    try {
      const href = parseUrl(url);
      add({ id: newId(), type: "link", title: titleFor(href), url: href, note: "", bright: false, hidden: false, from: null, until: null });
      setUrl("");
      setError(undefined);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section>
      <form className="add" onSubmit={addLink} noValidate>
        <Field label="Add a link" placeholder="Web address, email or phone" value={url} inputMode="url" autoCapitalize="none" spellCheck={false}
          onChange={(e) => { setUrl(e.target.value); setError(undefined); }} error={error} />
        <Key type="submit" tone="bright" disabled={full}>Add</Key>
      </form>
      <div className="row">
        <Key small disabled={full} onClick={() => add({ id: newId(), type: "heading", text: "New heading", hidden: false })}>Add a heading</Key>
        <Key small disabled={full} onClick={() => add({ id: newId(), type: "text", text: "A few words.", hidden: false })}>Add text</Key>
      </div>
      {full && <p className="note">A page holds {LIMITS.blocks} items. Remove one to add another.</p>}
      <Reorder.Group axis="y" values={blocks.map((b) => b.id)} className="blocks"
        onReorder={(ids: string[]) => patch((d) => ({ blocks: ids.flatMap((id) => d.blocks.find((b) => b.id === id) ?? []) }))}>
        {blocks.map((b, i) => <Row key={b.id} block={b} index={i} count={blocks.length} {...shared} />)}
      </Reorder.Group>
    </section>
  );
}

const day = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
function stateOf(b: Block, now: number): string | null {
  if (b.hidden) return "Hidden";
  if (b.type !== "link") return null;
  if (b.from !== null && now < b.from) return `Appears ${day(b.from)}`;
  if (b.until !== null && now >= b.until) return `Ended ${day(b.until)}`;
  return b.until !== null ? `Until ${day(b.until)}` : null;
}

function Row({ block: b, index, count, now, errorAt, patch, onRemove }: Shared & { block: Block; index: number; count: number }) {
  const drag = useDragControls();
  const [open, setOpen] = useState(false);
  const set = (change: Partial<LinkBlock> & { text?: string }) =>
    patch((d) => ({ blocks: d.blocks.map((x) => (x.id === b.id ? ({ ...x, ...change } as Block) : x)) }));
  const move = (by: number) =>
    patch((d) => {
      const from = d.blocks.findIndex((x) => x.id === b.id);
      const to = from + by;
      return to < 0 || to >= d.blocks.length ? {} : { blocks: d.blocks.toSpliced(from, 1).toSpliced(to, 0, d.blocks[from]) };
    });
  const at = (f: string) => errorAt(`${b.id}.${f}`);
  const label = b.type === "link" ? b.title || prettyUrl(b.url) : b.text.slice(0, 30) || NAMES[b.type];
  const state = stateOf(b, now);

  return (
    <Reorder.Item value={b.id} dragListener={false} dragControls={drag} className="block" data-off={!isLive(b, now) || undefined}>
      <button type="button" className="grip" aria-label={`Move ${label}, item ${index + 1} of ${count}. Use the arrow keys.`}
        onPointerDown={(e) => drag.start(e)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          move(e.key === "ArrowUp" ? -1 : 1);
        }}><i /></button>
      <div className="block-body">
        {b.type === "link" ? (
          <>
            <Field hideLabel label="Label" placeholder="Label" value={b.title} maxLength={LIMITS.title} onChange={(e) => set({ title: e.target.value })} error={at("title")} />
            <Field hideLabel label="Address" placeholder="Address" value={b.url.replace(/^(mailto|tel):/, "")} inputMode="url" autoCapitalize="none" spellCheck={false} onChange={(e) => set({ url: e.target.value })} error={at("url")} />
          </>
        ) : (
          <Field hideLabel label={b.type === "heading" ? "Heading" : "Text"} multiline={b.type === "text"} rows={3} value={b.text}
            maxLength={b.type === "heading" ? LIMITS.title : LIMITS.text} onChange={(e) => set({ text: e.target.value })} error={at("text")} />
        )}
        <div className="row block-row">
          {b.type === "link" && <Key small aria-expanded={open} aria-pressed={open} onClick={() => setOpen(!open)}>Options</Key>}
          {b.type !== "link" && <Key small onClick={() => set({ hidden: !b.hidden })}>{b.hidden ? "Show" : "Hide"}</Key>}
          <Key small aria-label={`Remove ${label}`} onClick={() => { onRemove(b, index); patch((d) => ({ blocks: d.blocks.filter((x) => x.id !== b.id) })); }}>Remove</Key>
          {state && <span className="block-state" suppressHydrationWarning>{state}</span>}
        </div>
        {open && b.type === "link" && (
          <div className="options">
            <Field label="Small print" hint="A second line under the label" value={b.note} maxLength={LIMITS.note} onChange={(e) => set({ note: e.target.value })} error={at("note")} />
            <KeySwitch label="Bright key" hint="Uses the theme's stand-out colour" on={b.bright} onChange={(bright) => set({ bright })} />
            <KeySwitch label="Hide this link" on={b.hidden} onChange={(hidden) => set({ hidden })} />
            <div className="pair">
              <When label="Appears" value={b.from} onChange={(from) => set({ from })} error={at("from")} />
              <When label="Disappears" value={b.until} onChange={(until) => set({ until })} error={at("until")} />
            </div>
            <p className="note">Times are in your own time zone. Leave them empty to always show the link.</p>
          </div>
        )}
      </div>
    </Reorder.Item>
  );
}

function When({ label, value, onChange, error }: { label: string; value: number | null; onChange: (ms: number | null) => void; error?: string }) {
  const local = value === null ? "" : new Date(value - new Date(value).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  return <Field label={label} type="datetime-local" value={local} error={error} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).getTime() : null)} />;
}
