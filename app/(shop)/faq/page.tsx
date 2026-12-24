import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { getSettings } from "@/lib/settings";
import { RESERVE_MINUTES } from "@/lib/site";

export const metadata = { title: "How buying a Mobile Legends account works", description: "Payment, delivery, installments, refunds and the risks of buying a Mobile Legends account, answered plainly.", alternates: { canonical: "/faq" } };

export default async function Faq() {
  const { emiDelivery } = await getSettings();
  const qa: [string, string][] = [
    ["What do I get when I buy an account?", "The login ID, the password and any recovery details we hold for that account. They appear on your order page after you sign in."],
    ["How fast is delivery?", "It depends on the listing. Accounts marked automatic are delivered as soon as the payment is verified. For the rest, our team checks the payment first and then releases the login. Each listing says which one applies."],
    ["Will you send the password on WhatsApp?", "No. WhatsApp messages only tell you that something changed and link to your order. Anyone who sends you a login or asks for one in chat is not us."],
    ["What should I do right after I log in?", "Change the password, replace the linked email and phone with your own, and sign out other devices. Keep a screenshot of the finished settings."],
    ["Does adding an account to my cart hold it?", `No. Every account is one of a kind, and it is held for ${RESERVE_MINUTES} minutes once you place the order. If you do not pay in that time it goes back on sale.`],
    ["Can I pay in installments?", emiDelivery ? `Yes, on accounts that show an installment price. You pay the first installment at checkout and one each month after that. The login is delivered after your ${emiDelivery === "after_first" ? "first" : "last"} installment.` : "Not at the moment. If that changes, eligible accounts will show an installment price."],
    ["Can the original owner take the account back?", "It can happen with any transferred game account, which is why you should change every linked detail straight away. If it happens, tell us from your order page. The refund policy explains what is covered."],
    ["Does the game publisher allow this?", "We are not connected to Moonton. Game publishers commonly restrict selling or transferring accounts, and they can suspend one without notice. Read the publisher's current terms and only buy if you accept that risk."],
    ["What do the weapon pictures mean?", "Accounts without screenshots show our own artwork. Its colour is the skin tier the account is known for: gold is Legend, red is Collector, purple is Epic, blue is Special and green is Elite. The weapon itself is not part of the account."],
  ];
  return (
    <div className="wrap max-w-4xl pt-8 lg:pt-16">
      <JsonLd data={{ "@type": "FAQPage", mainEntity: qa.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }} />
      <h1 className="display text-4xl lg:text-5xl">How buying works</h1>
      <ol className="mt-8 grid gap-3 sm:grid-cols-3 lg:mt-12">
        {[["Pick an account", "Check the rank, screenshots and skin list. Ask us if something is missing."], ["Pay", `The account is held for you for ${RESERVE_MINUTES} minutes while you pay.`], ["Open your order page", "Sign in to see the login, then change the password and linked email."]].map(([t, d], i) => (
          <li key={t} className="card p-5"><span aria-hidden="true" className="grid size-9 place-items-center rounded-full border border-edge text-sm font-semibold">{i + 1}</span><h2 className="mt-5 text-lg">{t}</h2><p className="mt-1 text-sm text-soft">{d}</p></li>
        ))}
      </ol>
      <h2 className="display mt-16 text-[28px] lg:text-[36px]">Questions</h2>
      <dl className="mt-2">{qa.map(([q, a]) => <div key={q} className="border-b border-line py-5"><dt className="text-lg">{q}</dt><dd className="mt-2 max-w-[68ch] text-soft">{a}</dd></div>)}</dl>
      <p className="mt-8 text-soft">Still unsure? <Link href="/contact" className="link">Ask support</Link>.</p>
    </div>
  );
}
