import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Provider } from "@/dash/context";
import { Shell } from "@/dash/Shell";
import { isAdmin } from "@/server/admin";
import { docOf, earnedBadges, sessionUser } from "@/server/store";
import { me, tokens } from "@/server/session";
import "@/dash/dash.css";

export const metadata = { title: "Your page | alrighty.cyou" };
export default async function Layout({ children }: { children: ReactNode }) {
  const user = await me();
  if (!user) redirect("/login");
  const accounts = (await tokens()).map((t) => sessionUser(t)?.handle).filter((h): h is string => !!h);
  return (
    <Provider doc={docOf(user)} info={{ handle: user.handle, uid: user.id, created: user.created, views: user.views, badges: earnedBadges(user) }}>
      <Shell accounts={accounts} admin={isAdmin(user)}>{children}</Shell>
    </Provider>
  );
}
