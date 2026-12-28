import { embedOf, type FileRow, type User } from "./store.ts";

/** Fills in what someone wrote for their file links. */
export function embedText(user: User, f: FileRow) {
  const e = embedOf(user);
  const size = f.size < 1048576 ? `${Math.max(1, Math.round(f.size / 1024))} KB` : `${(f.size / 1048576).toFixed(1)} MB`;
  const fill = (s: string) => s.replaceAll("{name}", f.name).replaceAll("{size}", size).replaceAll("{user}", user.handle);
  return { title: fill(e.title || "{name}"), description: fill(e.description || "{size}, uploaded by {user}"), color: e.color, size };
}
