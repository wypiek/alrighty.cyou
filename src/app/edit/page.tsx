import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { currentUser, store } from "@/lib/server";

export const metadata: Metadata = { title: "Edit your page · alrighty" };

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { doc, version, avatar } = store().page(user.id);
  return <Editor handle={user.handle} initial={doc} version={version} initialAvatar={avatar} />;
}
