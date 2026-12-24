import Link from "next/link";
import { Article } from "@/components/article";

export const metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <Article title="Privacy policy" intro="What we keep about you, why, and who else sees it.">
      <h2>What we collect</h2>
      <ul>
        <li>Your name, email, phone number and an unreadable hash of your password</li>
        <li>Your orders, payment references, reviews and messages to support</li>
        <li>The IP address behind sign-up attempts, order changes and views of login details, to spot misuse</li>
      </ul>
      <p>We do not collect card, UPI or bank details. Those go straight to the payment provider.</p>
      <h2>Who receives it</h2>
      <p>Razorpay receives your name, email, phone and order amount to take the payment. WhatsApp and our email provider receive your contact details and the text of order updates. We do not sell your data.</p>
      <h2>Cookies</h2>
      <p>We use three cookies: one keeps you signed in, one remembers your cart and one lists the last accounts you viewed. There are no advertising cookies.</p>
      <h2>Your choices</h2>
      <p>You can change your name and phone number on your dashboard. To get a copy of your data or have it deleted, <Link href="/contact" className="link">contact support</Link>. We keep order and payment records for as long as tax law requires.</p>
    </Article>
  );
}
