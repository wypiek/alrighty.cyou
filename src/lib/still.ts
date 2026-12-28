"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const watch = (tell: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
};
/** Whether someone asked for less movement. Says no until the page has woken up, as the server had to. */
export const useStill = () => useSyncExternalStore(watch, () => matchMedia(QUERY).matches, () => false);
