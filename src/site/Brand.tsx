import Link from "next/link";

/** The mark: a lowercase a whose tail runs on into a nod. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      <rect width="32" height="32" rx="10" fill="#ffd23f" />
      <path d="M20.200 9.500v9.800c0 2.600 1.500 3.700 3.200 3.700 1.300 0 2.400-.6 3.100-1.600" fill="none" stroke="#1b2a5c" strokeWidth="3.600" strokeLinecap="round" />
      <circle cx="13.300" cy="16.200" r="5.900" fill="none" stroke="#1b2a5c" strokeWidth="3.600" />
    </svg>
  );
}
export function Brand({ href = "/" }: { href?: string }) {
  return <Link href={href} className="inline-flex items-center gap-2.5 text-[20px] font-bold tracking-[-.02em]" style={{ fontVariationSettings: '"FLAR" 100, "VOLM" 60' }}><Mark />alrighty</Link>;
}
export function Bar({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="bar">
      <Brand />
      <nav className="ml-auto flex items-center gap-6">
        <Link href="/templates" className="max-sm:hidden">Templates</Link>
        <Link href="/leaderboard" className="max-sm:hidden">Leaderboard</Link>
        {signedIn ? <Link href="/dash" className="btn">Your page</Link> : <><Link href="/login">Sign in</Link><Link href="/signup" className="btn" data-main>Get a page</Link></>}
      </nav>
    </header>
  );
}
