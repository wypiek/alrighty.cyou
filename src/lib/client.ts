"use client";

/** Calls the API. Failures throw an Error whose message can be shown as it is. */
export async function call<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api/" + path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } }) });
  } catch {
    throw new Error("Couldn't reach the site. Check your connection and try again.");
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? "Something broke on our side. Try again in a moment.");
  return data as T;
}

export function upload(file: Blob, name: string, slot: string, folder = "", onProgress?: (p: number) => void): Promise<{ url: string }> {
  return new Promise((ok, bad) => {
    const x = new XMLHttpRequest();
    x.open("POST", `/api/file?slot=${slot}&folder=${encodeURIComponent(folder)}`);
    x.responseType = "json";
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => (x.status < 300 ? ok(x.response) : bad(new Error(x.response?.error ?? "The upload failed. Try again.")));
    x.onerror = () => bad(new Error("The upload was cut off. Check your connection and try again."));
    const f = new FormData();
    f.append("file", file, name);
    x.send(f);
  });
}
export const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
