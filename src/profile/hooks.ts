"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Doc } from "@/lib/doc";
import type { Card } from "@/server/live";

export type LiveCard = Card & { decoration?: string; tag?: string; avatar?: string };

/** undefined while loading, null when there is nothing to show. */
export function useLive(kind: string, id: string, every = 60): LiveCard | null | undefined {
  const [card, setCard] = useState<LiveCard | null | undefined>(undefined);
  useEffect(() => {
    if (!id) return setCard(null);
    let gone = false;
    const load = () =>
      document.hidden ? undefined : fetch(`/api/live?kind=${kind}&id=${encodeURIComponent(id)}`).then((r) => r.json())
        .then((r) => !gone && setCard(r.card ?? null), () => !gone && setCard((c) => c ?? null));
    const wait = setTimeout(load, 250);
    const timer = setInterval(load, every * 1000);
    return () => { gone = true; clearTimeout(wait); clearInterval(timer); };
  }, [kind, id, every]);
  return card;
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Types each line out, holds it, erases it and moves to the next. */
export function useTyped(lines: string[], o: Doc["bio"], still: boolean) {
  const [out, setOut] = useState(lines[0] ?? "");
  const key = lines.join("\n");
  useEffect(() => {
    const all = key.split("\n").filter(Boolean);
    if (still || !all.length) return setOut(all[0] ?? "");
    let line = 0, n = 0, back = false, timer: ReturnType<typeof setTimeout>;
    const run = () => {
      const chars = [...all[line]];
      n += back ? -1 : 1;
      setOut(chars.slice(0, n).join(""));
      let wait = back ? o.erase : o.type;
      if (!back && n >= chars.length) {
        if (all.length === 1) return;
        back = true;
        wait = o.hold;
      } else if (back && n <= 0) {
        back = false;
        line = (line + 1) % all.length;
        wait = 350;
      }
      timer = setTimeout(run, wait);
    };
    setOut("");
    timer = setTimeout(run, 300);
    return () => clearTimeout(timer);
  }, [key, o.type, o.erase, o.hold, still]);
  return out;
}

export function useAudio(a: Doc["audio"], open: boolean) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [volume, setVol] = useState(a.volume);
  const tracks = a.tracks.filter((t) => t.src);
  const track = tracks[at % Math.max(1, tracks.length)];
  const wanted = useRef(false);

  useEffect(() => setVol(a.volume), [a.volume]);
  useEffect(() => {
    if (a.shuffle && tracks.length > 1) setAt(Math.floor(Math.random() * tracks.length));
    // only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (el.current) el.current.volume = (volume / 100) ** 1.6; }, [volume, track?.src]);

  const play = useCallback(() => { wanted.current = true; el.current?.play().catch(() => setPlaying(false)); }, []);
  const toggle = useCallback(() => {
    if (el.current?.paused) play();
    else { wanted.current = false; el.current?.pause(); }
  }, [play]);
  const go = useCallback((d: number) => {
    wanted.current = true;
    if (tracks.length < 2) { if (el.current) el.current.currentTime = 0; return play(); }
    setAt((i) => a.shuffle && d > 0 ? (i + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length : (i + d + tracks.length) % tracks.length);
  }, [tracks.length, a.shuffle, play]);
  useEffect(() => { if (open && tracks.length) play(); }, [open, play, tracks.length]);

  const bind = {
    ref: el, src: track?.src, preload: "metadata" as const, loop: tracks.length < 2,
    onPlay: () => setPlaying(true), onPause: () => setPlaying(false), onEnded: () => go(1),
    onTimeUpdate: (e: React.SyntheticEvent<HTMLAudioElement>) => setTime(e.currentTarget.currentTime),
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      setLength(e.currentTarget.duration);
      if (at === 0 && a.start && a.start < e.currentTarget.duration) e.currentTarget.currentTime = a.start;
      if (wanted.current) play();
    },
  };
  const seek = (t: number) => { if (el.current) el.current.currentTime = t; setTime(t); };
  return { bind, track, count: tracks.length, playing, time, length, volume, setVolume: setVol, toggle, go, seek };
}
export type Audio = ReturnType<typeof useAudio>;
