"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/client";
import { Invalid, isLive, parseDoc, type Block, type Doc } from "@/lib/doc";
import { BioPage } from "../BioPage";
import { Brand } from "../Brand";
import { Key, KeyChoice } from "../keys";
import { Account } from "./Account";
import { Links } from "./Links";
import { Look } from "./Look";
import { Numbers } from "./Numbers";
import { Profile } from "./Profile";

export type Patch = (change: Partial<Doc> | ((doc: Doc) => Partial<Doc>)) => void;
type Tab = "links" | "profile" | "look" | "numbers" | "account";
const TABS: { value: Tab; label: string }[] = [
  { value: "links", label: "Links" }, { value: "profile", label: "Profile" }, { value: "look", label: "Look" },
  { value: "numbers", label: "Numbers" }, { value: "account", label: "Account" },
];

/** Saves shortly after the last change, one request at a time, and never sends a page that doesn't validate. */
function useAutosave(initial: Doc, firstVersion: number) {
  const [doc, setDoc] = useState(initial);
  const [status, setStatus] = useState<"saved" | "saving" | "waiting" | "invalid" | "failed" | "conflict">("saved");
  const [problem, setProblem] = useState<{ field?: string; message: string } | null>(null);
  const version = useRef(firstVersion);
  const latest = useRef(initial);
  const saved = useRef(initial);
  const running = useRef(false);

  const save = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      while (saved.current !== latest.current) {
        const sending = latest.current;
        parseDoc(sending);
        setStatus("saving");
        const out = await api<{ version: number }>("page", "PUT", { doc: sending, version: version.current });
        version.current = out.version;
        saved.current = sending;
      }
      setStatus("saved");
      setProblem(null);
    } catch (e) {
      if (e instanceof Invalid) setStatus("invalid");
      else if (e instanceof ApiError && e.status === 409) setStatus("conflict");
      else setStatus("failed");
      setProblem({ field: (e as Invalid).field, message: (e as Error).message });
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    if (latest.current === doc) return;
    latest.current = doc;
    const timer = setTimeout(save, 600);
    return () => clearTimeout(timer);
  }, [doc, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (saved.current !== latest.current) e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, []);

  const patch: Patch = useCallback((change) => {
    setStatus((s) => (s === "conflict" ? s : "waiting"));
    setDoc((d) => ({ ...d, ...(typeof change === "function" ? change(d) : change) }));
  }, []);
  return { doc, patch, status, problem, save };
}

export function Editor({ handle, initial, version, initialAvatar }: { handle: string; initial: Doc; version: number; initialAvatar: string | null }) {
  const { doc, patch, status, problem, save } = useAutosave(initial, version);
  const [tab, setTab] = useState<Tab>("links");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [avatar, setAvatar] = useState(initialAvatar);
  const [removed, setRemoved] = useState<{ block: Block; index: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 9000);
    return () => clearTimeout(timer);
  }, [removed]);

  const errorAt = (field: string) => (problem?.field === field ? problem.message : undefined);
  const src = avatar && `/a/${handle}?v=${avatar}`;
  const says = {
    saved: doc.published ? "Saved. Your page is live." : "Saved. Your page is off.", waiting: "Saving", saving: "Saving",
    invalid: `Not saved: ${problem?.message}`, failed: `Not saved: ${problem?.message}`, conflict: problem?.message,
  }[status];

  return (
    <div className="editor" data-view={view}>
      <header className="editor-bar">
        <Brand />
        <p role="status" className={status === "invalid" || status === "failed" || status === "conflict" ? "status status-bad" : "status"} suppressHydrationWarning>{says}</p>
        {status === "failed" && <Key small onClick={save}>Try again</Key>}
        {status === "conflict" && <Key small onClick={() => location.reload()}>Reload</Key>}
        <div className="editor-share">
          <Key small onClick={() => navigator.clipboard.writeText(`https://alrighty.cyou/${handle}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => {})}>{copied ? "Copied" : "Copy link"}</Key>
          <a className="key key-small" href={`/${handle}`} target="_blank" rel="noopener"><span className="cap">Open page</span></a>
        </div>
      </header>

      <div className="editor-switch"><KeyChoice small label="View" value={view} onChange={setView} options={[{ value: "edit", label: "Edit" }, { value: "preview", label: "Preview" }]} /></div>

      <main className="editor-desk">
        <h1 className="sr-only">Edit your page</h1>
        <KeyChoice label="Section" value={tab} onChange={setTab} options={TABS} />
        {tab === "links" && <Links blocks={doc.blocks} now={now} patch={patch} errorAt={errorAt} onRemove={(block, index) => setRemoved({ block, index })} />}
        {tab === "profile" && <Profile doc={doc} patch={patch} errorAt={errorAt} avatar={src} onAvatar={setAvatar} />}
        {tab === "look" && <Look doc={doc} patch={patch} />}
        {tab === "numbers" && <Numbers blocks={doc.blocks} />}
        {tab === "account" && <Account handle={handle} doc={doc} patch={patch} />}
      </main>

      <aside className="editor-preview" aria-label="Preview">
        <div className="slab">
          <BioPage preview handle={handle} name={doc.name} bio={doc.bio} theme={doc.theme} shape={doc.shape} avatar={src}
            hasContact={!!(doc.contact.email || doc.contact.phone)} blocks={doc.blocks.filter((b) => isLive(b, now))} />
        </div>
      </aside>

      {removed && (
        <div className="undo" role="status">
          <span>Removed “{removed.block.type === "link" ? removed.block.title : removed.block.text.slice(0, 40) || removed.block.type}”</span>
          <Key small onClick={() => {
            patch((d) => ({ blocks: d.blocks.toSpliced(removed.index, 0, removed.block) }));
            setRemoved(null);
          }}>Undo</Key>
        </div>
      )}
    </div>
  );
}
