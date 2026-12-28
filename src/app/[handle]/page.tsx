import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ProfileView } from "@/profile/ProfileView";
import { docOf, earnedBadges, findPage, visible } from "@/server/store";

type P = { params: Promise<{ handle: string }> };
const find = cache((h: string) => {
  const hit = findPage(decodeURIComponent(h));
  return hit && visible(hit.user) ? hit : null;
});

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params;
  const hit = find(handle);
  if (!hit) return { title: "Nobody here | alrighty.cyou" };
  const { user } = hit, doc = docOf(user), m = doc.meta;
  const title = m.title || `${doc.name || user.handle} (@${user.handle})`;
  const description = m.description || doc.bio.lines.filter(Boolean).join(" ").slice(0, 180) || `${doc.name || user.handle}’s links, all in one place.`;
  const image = { url: `/api/card/${user.handle}?v=${user.updated}-2`, width: 1200, height: 630 };
  return {
    title, description,
    icons: m.favicon ? { icon: m.favicon } : undefined,
    robots: m.index ? undefined : { index: false },
    alternates: { canonical: "/" + user.handle },
    openGraph: { title, description, url: "/" + user.handle, siteName: "alrighty.cyou", type: "profile", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
export async function generateViewport({ params }: P) {
  const hit = find((await params).handle);
  return { themeColor: hit ? docOf(hit.user).meta.color : "#c4e3d0" };
}

export default async function Page({ params }: P) {
  const hit = find((await params).handle);
  if (!hit) notFound();
  if (hit.alias) redirect("/" + hit.user.handle);
  const u = hit.user;
  return <ProfileView mode="live" doc={docOf(u)} info={{ handle: u.handle, uid: u.id, created: u.created, views: u.views, badges: earnedBadges(u) }} />;
}
