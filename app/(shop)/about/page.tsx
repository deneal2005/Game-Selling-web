import Link from "next/link";
import { Article } from "@/components/article";
import { SITE } from "@/lib/site";

export const metadata = { title: "About us", description: `What ${SITE.name} sells and how listings are made.`, alternates: { canonical: "/about" } };

export default function About() {
  return (
    <Article title="About us" intro={`${SITE.name} sells ready-made Mobile Legends accounts to players in India.`}>
      <h2>How a listing is made</h2>
      <p>We buy an account from its owner, record what is on it, and list it with its rank, screenshots and skin count. Login details are encrypted when we store them and only shown to the buyer.</p>
      <h2>What we are not</h2>
      <p>We are an independent shop. Moonton does not run, endorse or approve us, and we cannot promise how a publisher will treat a transferred account. The <Link href="/refunds" className="link">refund and dispute policy</Link> says what we cover.</p>
    </Article>
  );
}
