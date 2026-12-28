import Link from "next/link";
import { Site } from "@/site/Brand";

export const metadata = { title: "Nothing here | alrighty.cyou" };
export default function NotFound() {
  return (
    <Site nav={<></>}>
      <main className="card-form">
        <h1 className="big">Nothing at this address.</h1>
        <p>The page may have moved, or nobody has taken this name yet. If so, it could be yours.</p>
        <div className="flex flex-wrap gap-3"><Link href="/signup" className="btn" data-main>Claim it</Link><Link href="/" className="btn">What is this?</Link></div>
      </main>
    </Site>
  );
}
