import { Heart, House, Search, ShoppingCart, UserRound } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { GemDefs } from "@/components/mosaic";
import { Preview } from "@/components/preview";
import { Toaster } from "@/components/toast";
import { TabBar } from "@/components/tab-bar";
import { getUser } from "@/lib/auth";
import { cartIds } from "@/lib/cart";
import { listCategories } from "@/lib/catalog";
import { SITE } from "@/lib/site";

const icon = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;

export function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-base font-medium" style={{ fontStretch: "116%" }}>
      <svg viewBox="0 0 12 12" className="size-5" aria-hidden="true"><path fillRule="evenodd" fill="currentColor" d="M3 0H9L12 3V9L9 12H3L0 9V3ZM4 2.6L2.6 4V8L4 9.4H8L9.4 8V4L8 2.6Z" /></svg>
      {SITE.name}
    </span>
  );
}

const Count = ({ n }: { n: number }) => (n ? <span key={n} className="pop grid h-5 min-w-5 place-items-center rounded-md bg-ink px-1 text-xs font-medium text-deep">{n}</span> : null);

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [user, cart, categories] = await Promise.all([getUser(), cartIds(), listCategories()]);
  const account = user ? "/dashboard" : "/login";
  return (
    <>
      {process.env.PREVIEW_PATH && <Preview base={process.env.PREVIEW_PATH} />}
      <GemDefs />
      <a href="#main" className="btn-main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
      <header style={{ viewTransitionName: "site-header" }} className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="wrap flex h-14 items-center gap-2 lg:h-16">
          <Link href="/" className="mr-auto py-2 lg:mr-6"><Wordmark /></Link>
          <nav aria-label="Main" className="mr-auto hidden items-center gap-1 lg:flex">
            {[["/accounts", "All accounts"], ["/faq", "How it works"], ["/contact", "Support"]].map(([href, label]) => (
              <Link key={href} href={href} className="btn-quiet btn-sm">{label}</Link>
            ))}
          </nav>
          <Form action="/accounts" role="search" className="relative hidden lg:block">
            <Search {...icon} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
            <input name="q" type="search" aria-label="Search accounts" placeholder="Hero, skin or rank" className="field h-9 w-60 pl-10" />
          </Form>
          <Link href="/accounts" aria-label="Search accounts" className="header-search btn-quiet -mr-2 size-11 px-0 lg:hidden"><Search {...icon} /></Link>
          <Link href="/wishlist" className="btn-quiet btn-sm hidden lg:inline-flex"><Heart {...icon} />Saved</Link>
          <Link href="/cart" className="btn-quiet btn-sm hidden lg:inline-flex"><ShoppingCart {...icon} />Cart<Count n={cart.length} /></Link>
          <Link href={account} className="btn-side btn-sm hidden lg:inline-flex">{user ? "My orders" : "Sign in"}</Link>
        </div>
      </header>
      <main id="main" className="flex-1 pb-16 lg:pb-24">{children}</main>
      <footer className="border-t border-line bg-deep pb-20 lg:pb-0">
        <div className="wrap grid gap-10 py-12 text-sm sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Wordmark />
            <p className="mt-4 text-mute">An independent shop. Not run, endorsed or approved by Moonton. Mobile Legends: Bang Bang is a trademark of its owner.</p>
          </div>
          {([
            ["Shop", [["/accounts", "All accounts"], ...categories.map((c) => [`/category/${c.slug}`, c.name])]],
            ["Help", [["/faq", "FAQ"], ["/contact", "Contact support"], ["/refunds", "Refunds and disputes"], ["/about", "About us"]]],
            ["Legal", [["/terms", "Terms and conditions"], ["/privacy", "Privacy policy"]]],
          ] as [string, string[][]][]).map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-sm text-mute" style={{ fontStretch: "100%" }}>{title}</h2>
              <ul className="mt-2">{links.map(([href, label]) => <li key={href}><Link href={href} className="block py-1.5 text-soft transition-colors hover:text-ink">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </footer>
      <Toaster />
      <TabBar items={[
        { href: "/", label: "Home", icon: <House {...icon} /> },
        { href: "/accounts", label: "Browse", icon: <Search {...icon} /> },
        { href: "/wishlist", label: "Saved", icon: <Heart {...icon} /> },
        { href: "/cart", label: "Cart", icon: <ShoppingCart {...icon} />, count: cart.length },
        { href: account, label: user ? "Orders" : "Sign in", icon: <UserRound {...icon} /> },
      ]} />
    </>
  );
}
