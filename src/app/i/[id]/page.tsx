import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { embedText } from "@/server/embed";
import { fileById, userById } from "@/server/store";
import { Site } from "@/site/Brand";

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
  return { themeColor: find((await params).id)?.color ?? "#c4e3d0" };
}
export default async function Page({ params }: P) {
  const x = find((await params).id);
  if (!x) notFound();
  const { f, src } = x;
  return (
    <Site nav={<a className="btn" data-small href={src} download={f.name}>Download</a>}>
      <main className="grid place-content-center justify-items-center gap-5 py-10 text-center">
        {f.mime.startsWith("image/") ? <img src={src} alt={f.name} className="max-h-[76dvh] max-w-full rounded-[14px]" /> : f.mime.startsWith("video/") ? <video src={src} controls className="max-h-[76dvh] max-w-full rounded-[14px]" /> : <audio src={src} controls className="w-full max-w-md" />}
        <p><b className="block">{f.name}</b><span className="text-muted-foreground text-[15px]">{x.size}, uploaded by <a className="text-foreground underline underline-offset-4" href={`/${x.user.handle}`}>{x.user.handle}</a> on {new Date(f.created).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" })}</span></p>
      </main>
    </Site>
  );
}
