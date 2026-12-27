import type { Metadata, Viewport } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { BioPage } from "@/components/BioPage";
import { visibleBlocks } from "@/lib/doc";
import { store } from "@/lib/server";
import { themeOf } from "@/lib/themes";

type Props = { params: Promise<{ handle: string }> };
const load = cache((handle: string) => store().publicPage(handle));
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = load((await params).handle);
  if (!page) return { title: "Nothing here · alrighty", robots: { index: false } };
  const title = page.doc.name || page.user.handle;
  const description = page.doc.bio || `${title}'s links, all in one place.`;
  const url = `/${page.user.handle}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "profile" }, twitter: { card: "summary_large_image" } };
}
export async function generateViewport({ params }: Props): Promise<Viewport> {
  return { themeColor: themeOf(load((await params).handle)?.doc.theme ?? "").desk };
}

export default async function Page({ params }: Props) {
  const { handle } = await params;
  const tidy = decodeURIComponent(handle).replace(/^@/, "").toLowerCase();
  if (tidy !== handle && /^[a-z0-9_-]+$/.test(tidy)) permanentRedirect(`/${tidy}`);
  const page = load(handle);
  if (!page) notFound();
  const { doc, user, avatar } = page;
  // Scheduled and hidden links, and the raw contact details, stay on the server.
  return (
    <main>
      <BioPage handle={user.handle} name={doc.name} bio={doc.bio} theme={doc.theme} shape={doc.shape}
        avatar={avatar && `/a/${user.handle}?v=${avatar}`} hasContact={!!(doc.contact.email || doc.contact.phone)} blocks={visibleBlocks(doc, Date.now())} />
    </main>
  );
}
