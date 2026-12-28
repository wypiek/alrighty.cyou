import { useId } from "react";

const RING = <circle cx="24" cy="26.500" r="9.250" />, TICK = <path d="M34.500 16.500v13l4.500 6 10.500-15" />;

/** The site's icon: a key with an "a" on it that ends in a tick. `mono` draws it in the text colour. */
export function Mark({ size = 24, mono, className }: { size?: number; mono?: boolean; className?: string }) {
  const id = useId();
  const line = { fill: "none", strokeWidth: 7.25, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (!mono)
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
        <rect x="4" y="13" width="56" height="48" rx="14" fill="#a32b10" />
        <g className="mark-cap"><rect x="4" y="3" width="56" height="47" rx="14" fill="#ff6a45" /><g stroke="#240a02" {...line}>{RING}{TICK}</g></g>
      </svg>
    );
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <mask id={id}>
        <rect x="4" y="13" width="56" height="48" rx="14" fill="#fff" />
        <rect x="4" y="3" width="56" height="46" rx="14" fill="#fff" stroke="#000" strokeWidth="7" paintOrder="stroke" />
        <g stroke="#000" {...line}>{RING}{TICK}</g>
      </mask>
      <rect width="64" height="64" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}
