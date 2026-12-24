import Link from "next/link";

export default function NotFound() {
  return <main className="wrap max-w-xl py-16"><h1 className="display text-4xl lg:text-5xl">This page does not exist</h1><p className="mt-3 text-soft">The account may have been removed, or the link is wrong.</p><Link href="/accounts" className="btn-main mt-6">Browse accounts</Link></main>;
}
