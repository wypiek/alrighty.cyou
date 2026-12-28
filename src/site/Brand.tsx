import Link from "next/link";
import type { ReactNode } from "react";
import { Mark } from "./Mark";

export const Brand = () => <Link href="/" className="btn brand" data-main aria-label="alrighty, front page">alrighty</Link>;

/** The frame around every public page. */
export function Site({ signedIn, nav, children }: { signedIn?: boolean; nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="site">
      <header className="bar">
        <Brand />
        <nav>{nav ?? <>
          <Link href="/templates" className="wide hover:underline underline-offset-4">Templates</Link>
          <Link href="/leaderboard" className="wide hover:underline underline-offset-4">Leaderboard</Link>
          {signedIn ? <Link href="/dash/edit/profile" className="btn" data-small>Edit my page</Link> : <Link href="/login" className="btn" data-small>Sign in</Link>}</>}
        </nav>
      </header>
      {children}
      <footer className="site-foot"><span className="flex items-center gap-2"><Mark size={22} />alrighty.cyou</span><nav><Link className="link" href="/templates">Templates</Link><Link className="link" href="/leaderboard">Leaderboard</Link><Link className="link" href="/privacy">Privacy</Link></nav></footer>
    </div>
  );
}
