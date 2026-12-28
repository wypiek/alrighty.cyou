import { notFound } from "next/navigation";
import { Editor } from "@/dash/Editor";
import { SECTIONS, type Section } from "@/dash/sections";

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!Object.hasOwn(SECTIONS, section)) notFound();
  return <Editor section={section as Section} />;
}
