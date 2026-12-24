import { Article } from "@/components/article";

export const metadata = { title: "Refund and dispute policy", alternates: { canonical: "/refunds" } };

export default function Refunds() {
  return (
    <Article title="Refund and dispute policy" intro="When we refund an order, when we do not, and how to raise a problem.">
      <h2>We refund in full when</h2>
      <ul>
        <li>The account was sold to someone else before your payment arrived</li>
        <li>We cannot deliver the login</li>
        <li>The login does not work when you first open it, and we cannot fix it</li>
        <li>The account is clearly different from its listing, such as a missing rare skin</li>
      </ul>
      <h2>We do not refund when</h2>
      <ul>
        <li>You changed your mind after the login was shown to you</li>
        <li>The account was lost because its password or linked details were not changed or were shared</li>
        <li>The publisher acts against the account for something done after delivery</li>
      </ul>
      <h2>How to raise a problem</h2>
      <p>Open the order and choose &ldquo;Something wrong with this order&rdquo;. Describe what happened as soon as you notice it, and keep screenshots. We reply on the order page and by message.</p>
      <h2>How refunds are paid</h2>
      <p>Refunds go back to the payment method you used. Banks usually take 5 to 7 working days. Refunding an installment order returns every installment you have paid.</p>
      <h2>If the previous owner recovers the account</h2>
      <p>Tell us from the order page straight away. We check whether the linked details were changed after delivery and work with you from there.</p>
    </Article>
  );
}
