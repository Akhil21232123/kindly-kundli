/** Shared legal copy. Prices from lib/pricing.ts; contact from NEXT_PUBLIC_GRIEVANCE_EMAIL (fallback hello@…). */
import { Icon } from "@/components/ds/Icon";
import { GRIEVANCE_EMAIL } from "@/components/ds/SiteFooter";
import { PRICE_TEXT, REFUND_POLICY_ENABLED } from "@/lib/pricing";

export const CONTACT = GRIEVANCE_EMAIL;
export const Mail = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export function PriceList() {
  return (
    <ul>
      <li><b>Your sky (Rashi Patra) — Free</b>: your birth-night sky, Chandra, nakshatra, yoni, gana and running dasha.</li>
      <li><b>Your 2027, preview — Free</b>: the year&apos;s theme, best and toughest month, Shani check, dasha periods, key dates.</li>
      <li><b>Your 2027, full year — {PRICE_TEXT.year}</b> (1 person): all twelve months.</li>
      <li><b>Full match — {PRICE_TEXT.match}</b> (opens for both people): exact Guna Milan score, all 8 kootas, doshas, fights, red flags, survival tips, the next 12 months. Can be split {PRICE_TEXT.split[0]} / {PRICE_TEXT.split[1]}.</li>
      <li><b>Full match + both 2027s — {PRICE_TEXT.bundle}</b> (separately {PRICE_TEXT.bundleSeparate}).</li>
      <li><b>3-match pack — {PRICE_TEXT.pack3}</b>, offered after a first purchase.</li>
    </ul>
  );
}

export function RefundPolicy() {
  if (!REFUND_POLICY_ENABLED) {
    return (
      <p>If you paid and your report didn&apos;t unlock, email <Mail /> with your check link and we&apos;ll fix it or refund you in full.</p>
    );
  }
  return (
    <>
      <p className="pz__callout"><Icon name="shield" size={20} /><span><b>24-hour refund, no forms.</b> Not happy with a report? Email us within 24 hours of buying it and we&apos;ll refund the full amount. No questions, no forms.</span></p>
      <ol>
        <li><b>Email</b> <Mail /> within 24 hours of your purchase. Include your check link or the Razorpay payment ID from your receipt so we can find the order.</li>
        <li><b>That&apos;s it.</b> We don&apos;t ask why, and there is nothing to fill in.</li>
        <li><b>We refund the full amount</b> through Razorpay to the original payment method (the same UPI account or card). Banks usually show it within 5 to 7 working days.</li>
      </ol>
      <p>After 24 hours the no-questions refund window closes, since the report has already been generated and delivered. If a report ever fails to unlock after you paid, we always fix it or refund you, whenever you tell us.</p>
      <p>Payments are one-time. There are no subscriptions and nothing renews automatically, so there is never anything to cancel.</p>
    </>
  );
}
