import Link from "next/link";
import { Brand } from "@/components/Brand";
import { Claim } from "@/components/Claim";
import { Keyboard } from "@/components/Keyboard";
import { KeyLink } from "@/components/keys";
import { Showcase } from "@/components/Showcase";
import { currentUser } from "@/lib/server";

export default async function Home() {
  const user = await currentUser();
  return (
    <div className="site">
      <header className="site-bar">
        <Brand />
        {user ? <KeyLink small href="/edit">Edit my page</KeyLink> : <KeyLink small href="/login">Sign in</KeyLink>}
      </header>
      <main>
        <section className="hero">
          <div className="hero-words">
            <h1>Put everything you do under one name.</h1>
            <p>A page of your links at an address people can remember. It takes about a minute, and we don't ask for your email.</p>
            <Claim />
          </div>
          <Showcase />
        </section>
        <section className="features">
          <h2>Press a key to see what it does.</h2>
          <Keyboard />
        </section>
      </main>
      <footer className="site-foot"><span>alrighty.cyou</span><Link href="/privacy">Privacy</Link></footer>
    </div>
  );
}
