import { useId, type ReactNode } from "react";

export type Opt = readonly [string, string];
/** One of several: the chosen key stays down. */
export function Keys({ label, value, set, options, small, quiet, tray, className = "", render }: { label: string; value: string; set: (v: string) => void; options: readonly Opt[]; small?: boolean; quiet?: boolean; tray?: boolean; className?: string; render?: (v: string, l: string) => ReactNode }) {
  const name = useId();
  return (
    <fieldset className={`${tray ? "tray" : "keys"} ${className}`} data-small={small || undefined}>
      <legend className={quiet ? "sr-only" : undefined}>{label}</legend>
      {options.map(([v, l]) => <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => set(v)} />{render ? render(v, l) : l}</label>)}
    </fieldset>
  );
}
