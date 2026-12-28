import Link from "next/link";
import { Brand } from "@/site/Brand";

export const metadata = { title: "Nobody here | alrighty.cyou" };
export default function NotFound() {
  return (
    <div className="min-h-dvh bg-(--cobalt) text-white flex flex-col p-6 sm:p-9">
      <Brand />
      <main className="my-auto grid gap-6 justify-items-start">
        <h1 className="flared text-[clamp(56px,11vw,150px)]">Nobody<br />lives here.</h1>
        <p className="text-lg max-w-[44ch]">The page moved, or this name was never taken. If it’s the second one, it could be yours.</p>
        <Link href="/signup" className="btn" data-main>Get a page</Link>
      </main>
    </div>
  );
}
