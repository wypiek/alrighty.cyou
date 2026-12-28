"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Toast, useToast } from "@/components/liquikit/toast";
import { GlassThemeProvider } from "@/components/liquikit/glass";
import { parseDoc, type Doc } from "@/lib/doc";
import { call, message } from "@/lib/client";
import type { Info } from "@/profile/ProfileView";

type Page = {
  doc: Doc; info: Info; dirty: boolean; saving: boolean;
  /** Changes one section, or a top-level field. */
  set: <K extends keyof Doc>(key: K, value: Doc[K] | Partial<Doc[K]>) => void;
  replace: (doc: Doc) => void; save: () => Promise<void>; undo: () => void;
  say: (title: string, description?: string) => void;
  attempt: (fn: () => Promise<unknown>) => Promise<boolean>;
};
const Ctx = createContext<Page | null>(null);
export const usePage = () => useContext(Ctx)!;
const DRAFT = "alrighty-draft";

export function Provider(p: { doc: Doc; info: Info; children: ReactNode }) {
  return <GlassThemeProvider theme="dark"><Toast.Provider timeout={3200}><Inner {...p} /><Toast.Viewport theme="dark" /></Toast.Provider></GlassThemeProvider>;
}
function Inner({ doc: first, info, children }: { doc: Doc; info: Info; children: ReactNode }) {
  const [saved, setSaved] = useState(first);
  const [doc, setDoc] = useState(first);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const add = useRef(toast.add);
  add.current = toast.add;
  const say = useCallback((title: string, description?: string) => { add.current({ title, description }); }, []);
  const dirty = useMemo(() => JSON.stringify(doc) !== JSON.stringify(saved), [doc, saved]);
  const now = useRef(doc);
  now.current = doc;

  const set = useCallback<Page["set"]>((key, value) => setDoc((d) => ({
    ...d, [key]: value && typeof value === "object" && !Array.isArray(value) ? { ...(d[key] as object), ...(value as object) } : value,
  })), []);
  const attempt = useCallback(async (fn: () => Promise<unknown>) => {
    try { await fn(); return true; } catch (e) { say("That didn’t work", message(e)); return false; }
  }, [say]);
  const save = useCallback(async () => {
    const sent = now.current;
    setSaving(true);
    await attempt(async () => {
      const { doc: kept } = await call<{ doc: Doc }>("PUT", "profile", { doc: sent });
      setSaved(kept);
      // Anything typed while saving stays, and stays unsaved.
      if (now.current === sent) setDoc(kept);
      say("Saved", `alrighty.cyou/${info.handle} is up to date.`);
    });
    setSaving(false);
  }, [attempt, info.handle, say]);

  // Someone who built a page on the front page before signing up gets to keep it.
  useEffect(() => {
    const raw = localStorage.getItem(DRAFT);
    if (!raw) return;
    localStorage.removeItem(DRAFT);
    try {
      const d = parseDoc(JSON.parse(raw));
      setDoc((cur) => ({ ...d, name: d.name || cur.name }));
    } catch {}
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); if (dirty) void save(); } };
    const leave = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    addEventListener("keydown", key);
    addEventListener("beforeunload", leave);
    return () => { removeEventListener("keydown", key); removeEventListener("beforeunload", leave); };
  }, [dirty, save]);

  const value = useMemo<Page>(() => ({
    doc, info, dirty, saving, set, save, say, attempt, undo: () => setDoc(saved), replace: (d) => { setSaved(d); setDoc(d); },
  }), [doc, info, dirty, saving, saved, set, save, say, attempt]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
