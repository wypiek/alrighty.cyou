import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { embedText } from "@/server/embed";
import { fileById, userById } from "@/server/store";
import { Brand } from "@/site/Brand";

type P = { params: Promise<{ id: string }> };
function find(id: string) {
  const f = fileById(id), user = f?.hosted ? userById(f.user) : undefined;
  return f && user ? { f, user, src: `/u/${f.id}.${f.ext}`, ...embedText(user, f) } : null;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const x = find((await params).id);
  if (!x) return {};
  const video = x.f.mime.startsWith("video/");
  return {
    title: x.title, description: x.description, robots: { index: false },
    openGraph: { title: x.title, description: x.description, siteName: "alrighty.cyou", ...(video ? { type: "video.other", videos: [{ url: x.src, type: x.f.mime }] } : x.f.mime.startsWith("image/") ? { images: [x.src] } : {}) },
    twitter: { card: "summary_large_image" },
  };
}
export async function generateViewport({ params }: P) {
  return { themeColor: find((await params).id)?.color ?? "#1d4ed8" };
}
export default async function Page({ params }: P) {
  const x = find((await params).id);
  if (!x) notFound();
  const { f, src } = x;
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="bar w-full"><Brand /><a className="btn ml-auto" href={src} download={f.name}>Download</a></header>
      <main className="grow grid place-items-center p-6">
        {f.mime.startsWith("image/") ? <img src={src} alt={f.name} className="max-h-[76dvh] max-w-full rounded-2xl" /> : f.mime.startsWith("video/") ? <video src={src} controls className="max-h-[76dvh] max-w-full rounded-2xl" /> : <audio src={src} controls className="w-full max-w-md" />}
      </main>
      <footer className="p-6 text-center"><b className="block">{f.name}</b><span className="text-muted-foreground text-[15px]">{x.size}, uploaded by <a className="text-foreground underline underline-offset-4" href={`/${x.user.handle}`}>{x.user.handle}</a> on {new Date(f.created).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" })}</span></footer>
    </div>
  );
}
