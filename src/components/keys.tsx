"use client";
// Parts made to match OriginKit's Tactile Button: a cap that sits on a fixed plate, changes
// only colour on hover, and drops flush when pressed. Here, a key that is down is a key that is on.
import Link from "next/link";
import { useId, type ComponentProps, type ReactNode } from "react";

type Tone = "plain" | "bright";
const cls = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

export function Key({ tone = "plain", small, wide, className, children, ...rest }: ComponentProps<"button"> & { tone?: Tone; small?: boolean; wide?: boolean }) {
  return (
    <button type="button" {...rest} className={cls("key", tone === "bright" && "key-bright", small && "key-small", wide && "key-wide", className)}>
      <span className="cap">{children}</span>
    </button>
  );
}

export function KeyLink({ tone = "plain", small, wide, className, children, ...rest }: ComponentProps<typeof Link> & { tone?: Tone; small?: boolean; wide?: boolean }) {
  return (
    <Link {...rest} className={cls("key", tone === "bright" && "key-bright", small && "key-small", wide && "key-wide", className)}>
      <span className="cap">{children}</span>
    </Link>
  );
}

/** One of several: the chosen key stays down. */
export function KeyChoice<T extends string>({ label, value, options, onChange, small }: {
  label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; small?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.value} className={cls("key", small && "key-small")}>
          <input type="radio" className="sr-only" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span className="cap">{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function KeySwitch({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="switch">
      <span className="key key-small">
        <input type="checkbox" role="switch" className="sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
        <span className="cap">{on ? "On" : "Off"}</span>
      </span>
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

/** An empty socket, the shape a key leaves behind. */
export function Field({ label, hint, error, prefix, multiline, hideLabel, ...rest }: {
  label: string; hint?: string; error?: string; prefix?: string; multiline?: boolean; hideLabel?: boolean;
} & Omit<ComponentProps<"input">, "prefix"> & { rows?: number }) {
  const id = useId();
  const note = error ?? hint;
  const props = { id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined };
  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>{label}</label>
      <div className="socket">
        {prefix && <span aria-hidden>{prefix}</span>}
        {multiline ? <textarea {...(rest as ComponentProps<"textarea">)} {...props} /> : <input {...rest} {...props} />}
      </div>
      {note && <p id={`${id}-note`} className={error ? "note note-bad" : "note"} role={error ? "alert" : undefined}>{note}</p>}
    </div>
  );
}
