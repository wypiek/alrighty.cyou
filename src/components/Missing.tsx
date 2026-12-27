"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { KeyLink } from "./keys";

export function Missing() {
  const name = decodeURIComponent(usePathname()).slice(1);
  const [free, setFree] = useState<string | null>(null);
  useEffect(() => {
    api<{ handle: string; free: boolean }>(`handle?q=${encodeURIComponent(name)}`).then((r) => setFree(r.free ? r.handle : null), () => {});
  }, [name]);
  return free ? (
    <div className="card-form">
      <h1>Nobody has “{free}” yet.</h1>
      <p>alrighty.cyou/{free} could be your page.</p>
      <div className="row"><KeyLink tone="bright" href={`/signup?name=${free}`}>Claim it</KeyLink><KeyLink href="/">What is this?</KeyLink></div>
    </div>
  ) : (
    <div className="card-form">
      <h1>Nothing at this address.</h1>
      <p>The page may be switched off, or the link may have a typo in it.</p>
      <div className="row"><KeyLink tone="bright" href="/">Go to alrighty</KeyLink></div>
    </div>
  );
}
