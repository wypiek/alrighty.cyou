"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { MetalText } from "@/components/ui/metal-text";
import type { Doc } from "@/lib/doc";

type Fx = Doc["nameFx"]["kind"];
const GLYPHS = "abcdefghijkmnopqrstuvwxyz0123456789#%&*+=?/<>";

/** Text that changes over time. The real name is always what a screen reader gets. */
function useScramble(text: string, kind: Fx, still: boolean) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    setShown(text);
    if (still) return;
    const chars = [...text];
    const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    let step = 0, timer: ReturnType<typeof setTimeout>;
    const run = () => {
      let wait = 45;
      if (kind === "decrypt") {
        // Settles left to right, rests, then starts over.
        const done = Math.floor(step / 3);
        setShown(chars.map((ch, i) => (i < done || ch === " " ? ch : pick())).join(""));
        if (done >= chars.length) { step = -1; wait = 5000; }
      } else if (kind === "shuffle") {
        const f = step % 60;
        setShown(f > 16 ? text : [...chars].sort(() => Math.random() - 0.5).join(""));
        wait = 70;
      } else {
        const n = chars.length, f = step % (2 * n + 24);
        setShown(chars.slice(0, f <= n ? f : f < n + 20 ? n : Math.max(0, 2 * n + 20 - f)).join("") || "\u200b");
        wait = f > n + 20 ? 70 : 130;
      }
      step++;
      timer = setTimeout(run, wait);
    };
    run();
    return () => clearTimeout(timer);
  }, [text, kind, still]);
  return shown;
}

export function Name({ text, fx, as: Tag = "span" }: { text: string; fx: Doc["nameFx"]; as?: "span" | "h1" }) {
  const still = useReducedMotion() ?? false;
  const timed = fx.kind === "decrypt" || fx.kind === "shuffle" || fx.kind === "typewriter";
  const scrambled = useScramble(text, fx.kind, still || !timed);
  const uid = useId().replace(/\W/g, "");
  const style = { "--n1": fx.color, "--n2": fx.color2 } as CSSProperties;

  let body;
  if (fx.kind === "chrome") body = <span className="dark"><MetalText every={3}>{text}</MetalText></span>;
  else if (timed) body = <>{scrambled}{fx.kind === "typewriter" && <i className="pf-caret" />}</>;
  else if (fx.kind === "wave") body = [...text].map((c, i) => <span key={i} className="pf-letter" style={{ animationDelay: `${i * 0.09}s` }}>{c === " " ? "\u00a0" : c}</span>);
  else if (fx.kind === "fuzzy" || fx.kind === "squiggle")
    body = (
      <>
        <svg width="0" height="0" className="pf-defs">
          <filter id={uid} x="-20%" y="-30%" width="140%" height="160%">
            <feTurbulence type={fx.kind === "fuzzy" ? "fractalNoise" : "turbulence"} baseFrequency={fx.kind === "fuzzy" ? "0.9 0.02" : "0.022"} numOctaves="2" seed="1">
              {!still && <animate attributeName="seed" values={fx.kind === "fuzzy" ? "1;9;4;13;7;2" : "1;2;3;4"} dur={fx.kind === "fuzzy" ? "0.42s" : "0.5s"} calcMode="discrete" repeatCount="indefinite" />}
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale={fx.kind === "fuzzy" ? 11 : 6} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <span style={{ filter: `url(#${uid})`, display: "inline-block" }}>{text}</span>
      </>
    );
  else body = text;

  const sparkle = fx.kind === "sparkle" || fx.kind === "rainbow-sparkle";
  return (
    <Tag className="pf-name" data-fx={fx.kind} data-text={text} style={style} aria-label={text}>
      <span aria-hidden className="pf-name-in" data-text={text}>{body}</span>
      {sparkle && <Sparkles color={fx.kind === "sparkle" ? fx.color2 : undefined} />}
    </Tag>
  );
}

const SPOTS = [[4, 18, 0], [22, 82, 0.9], [41, 6, 1.7], [60, 76, 0.4], [79, 14, 1.2], [96, 62, 2.1], [12, 58, 2.6], [88, 88, 3]];
function Sparkles({ color }: { color?: string }) {
  return (
    <span aria-hidden className="pf-sparkles">
      {SPOTS.map(([x, y, d], i) => (
        <svg key={i} viewBox="0 0 20 20" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s`, color: color ?? `hsl(${i * 47} 95% 72%)` }}>
          <path fill="currentColor" d="M10 0c.7 6 4 9.300 10 10-6 .7-9.300 4-10 10-.7-6-4-9.300-10-10 6-.7 9.300-4 10-10Z" />
        </svg>
      ))}
    </span>
  );
}
