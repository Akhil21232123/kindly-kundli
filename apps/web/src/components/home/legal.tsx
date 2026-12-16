/** Shared legal copy. Prices from lib/pricing.ts; contact from NEXT_PUBLIC_GRIEVANCE_EMAIL (fallback hello@…). */
import { Icon } from "@/components/ds/Icon";
import { GRIEVANCE_EMAIL } from "@/lib/site/business";
import { PRICE_DEEP_TEXT, PRICE_TEXT, REFUND_POLICY_ENABLED } from "@/lib/pricing";

export const CONTACT = GRIEVANCE_EMAIL;
export const Mail = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export function PriceList() {
  return (
    <ul>
      <li><b>Your sky (Rashi Patra), free</b>: your birth-night sky, Chandra rashi, nakshatra, yoni, gana, your kundli and running dasha.</li>
      <li><b>Kundli milan receipt, free</b>: both people&apos;s charts side by side and your pair type.</li>
      <li><b>Full match, {PRICE_TEXT.match}</b> (opens for both people): score out of 36, all 8 kootas, doshas, fights, red flags, survival tips, the next 12 months. Can be split {PRICE_TEXT.split[0]} + {PRICE_TEXT.split[1]}, or paid by the other person through a pay link.</li>
      <li><b>Your 2027 preview, free</b>: the year&apos;s theme, best and toughest month, Shani check, dasha periods, two life areas.</li>
      <li><b>Your 2027 full year, {PRICE_TEXT.year}</b> (one person): all nine life areas, travel windows, all twelve months with good days.</li>
      <li><b>Full match + both people&apos;s 2027, {PRICE_TEXT.bundle}</b> ({PRICE_TEXT.bundleSeparate} if bought separately).</li>
      <li><b>Your 2027 + 30-day Daily pass, {PRICE_TEXT.yearDaily}</b> (one person; {PRICE_TEXT.yearDailySeparate} if bought separately): the full 2027, plus the full Daily Kalesh report every day for 30 days from the day you buy.</li>
      <li><b>3-match pack, {PRICE_TEXT.pack3}</b> ({PRICE_TEXT.pack3Separate} as three single matches): three full-match credits, offered after a first purchase.</li>
      <li><b>Free extras</b>: the anonymous compatibility check, the friend group chart and the exam-day planner cost nothing. A match made through them opens at the full-match price.</li>
      <li><b>Gift a 2027, {PRICE_TEXT.year}</b>: the friend&apos;s next 2027 opens in full.</li>
      <li><b>Daily Kalesh, free every day</b>. <b>Full day report, {PRICE_TEXT.dailyDay}</b> (one person, one day). <b>30-day pass, {PRICE_TEXT.dailyPass}</b> (one person, 30 days from the day you buy).</li>
      <li><b>Ask one question, {PRICE_DEEP_TEXT.ask}</b> (one person, one question): free preview of how strong that area is and one line from the chart; the full answer (short answer, why, best months in the next 12, what to do and avoid) is paid.</li>
      <li><b>Big Decisions report, {PRICE_DEEP_TEXT.decide}</b> (one person, the next 24 months): career and job vs business, studies, relationships and marriage timing, money habits, where to live, best months for big moves, simple remedies. What&apos;s inside is free to see.</li>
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
        <li><b>We refund the full amount</b> through Razorpay to the original payment method (the same UPI account or card). We start it within 2 working days of your email, and it reaches your account within 5 to 7 working days after that.</li>
      </ol>
      <p>After 24 hours the no-questions refund window closes, since the report has already been generated and delivered. If a report ever fails to unlock after you paid, we always fix it or refund you, whenever you tell us.</p>
      <p>Payments are one-time. There are no subscriptions and nothing renews automatically, so there is never anything to cancel.</p>
    </>
  );
}
