import Link from "next/link";
import { Article } from "@/components/article";
import { getSettings } from "@/lib/settings";
import { RESERVE_MINUTES, SITE } from "@/lib/site";

export const metadata = { title: "Terms and conditions", alternates: { canonical: "/terms" } };

export default async function Terms() {
  const { emiDelivery } = await getSettings();
  return (
    <Article title="Terms and conditions" intro={`These terms apply to every purchase from ${SITE.name}.`}>
      <h2>What you are buying</h2>
      <p>You are buying the login details of an existing game account as it is described in the listing on the day you order. In-game balances, ranks and events can change with the season or by the publisher&apos;s decision.</p>
      <h2>Publisher rules</h2>
      <p>We are not connected to Moonton. Game publishers commonly restrict selling or transferring accounts and may suspend, recover or change an account at any time. By ordering you confirm that you have considered this and accept the risk, within the limits of our <Link href="/refunds" className="link">refund policy</Link>.</p>
      <h2>Orders and payment</h2>
      <p>An account is held for {RESERVE_MINUTES} minutes after you place an order. If the payment does not arrive in that time, the hold ends and the account can be sold to someone else. A payment that arrives after the account was sold is refunded in full.</p>
      <h2>Installments</h2>
      {emiDelivery
        ? <p>Where installments are offered, the first is due at checkout and the rest monthly. The full amount payable, including any fee, is shown before you order. The login is delivered after your {emiDelivery === "after_first" ? "first installment. If a later installment stays unpaid, we may stop support for the order and recover the amount due" : "last installment, and the account stays reserved for you until then"}.</p>
        : <p>Installments are not offered at the moment.</p>}
      <h2>Delivery and your part</h2>
      <p>Login details appear on your signed-in order page. Once they are shown to you, changing the password and the linked email or phone is your responsibility. Do not share them with anyone, including people who claim to be our staff.</p>
      <h2>Your account here</h2>
      <p>Keep your details correct and your password private. We may refuse or cancel orders we believe are fraudulent, and refund anything paid on them.</p>
    </Article>
  );
}
