import type { Metadata } from "next";
import { Brand } from "@/components/Brand";

export const metadata: Metadata = { title: "Privacy · alrighty" };

export default function Page() {
  return (
    <div className="site">
      <header className="site-bar"><Brand /></header>
      <main className="prose">
        <h1>What we keep</h1>
        <h2>If you visit someone's page</h2>
        <p>We add one to that page's total for the day. If you press a link we add one to that link's total, and if you arrived from another site we add one to that site's total. We don't set cookies for visitors, and we don't store your address, device or the time you came.</p>
        <p>Your address is held in memory for a few minutes so that nobody can flood the site. It is never written down.</p>
        <h2>If you make a page</h2>
        <p>We keep your name, what you put on your page, your picture, and scrambled copies of your password and recovery code that we can't read back. Signing in sets one cookie, which keeps you signed in for 60 days.</p>
        <p>You can download all of it or delete all of it under Account. Deleting is immediate.</p>
      </main>
    </div>
  );
}
