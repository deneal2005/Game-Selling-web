"use client";

export default function ShopErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap max-w-xl pt-16"><h1 className="display text-4xl lg:text-5xl">This page hit a problem</h1><p className="mt-3 text-soft">Nothing was charged by this error. Try again, and contact support if it keeps happening.</p><button onClick={reset} className="btn-main mt-6">Try again</button></div>;
}
