/** Shared legal copy. Prices from lib/pricing.ts; contact from NEXT_PUBLIC_GRIEVANCE_EMAIL (fallback hello@…). */
import { Icon } from "@/components/ds/Icon";
import { GRIEVANCE_EMAIL } from "@/lib/site/business";
import { PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";

export const CONTACT = GRIEVANCE_EMAIL;
export const Mail = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export function PriceList() {
  return (
    <ul>
      <li><b>Your sky (Rashi Patra), free</b>: your birth-night sky, Chandra rashi, nakshatra, yoni, gana, your kundli and running dasha.</li>
      <li><b>Kundli milan receipt, free</b>: both people&apos;s charts side by side and your pair type.</li>
      <li><b>Full match, {PRICE_TEXT.match}</b> (opens for both people): score out of 36, all 8 kootas, doshas, fights, red flags, survival tips, the next 12 months. Can be split {PRICE_TEXT.split[0]} + {PRICE_TEXT.split[1]}, or paid by the other person through a pay link.</li>
      <li><b>Your year ahead preview, free</b>: the year&apos;s theme, best and toughest month, Shani check, dasha periods, two life areas.</li>
      <li><b>Your year ahead full year, {PRICE_TEXT.year}</b> (one person): all nine life areas, travel windows, all twelve months with good days.</li>
      <li><b>Full match + both people&apos;s year ahead, {PRICE_TEXT.bundle}</b> ({PRICE_TEXT.bundleSeparate} if bought separately).</li>
      <li><b>Your year ahead + 30-day Daily pass, {PRICE_TEXT.yearDaily}</b> (one person; {PRICE_TEXT.yearDailySeparate} if bought separately): the full year ahead, plus the full Daily Kalesh report every day for 30 days from the day you buy.</li>
      <li><b>3-match pack, {PRICE_TEXT.pack3}</b> ({PRICE_TEXT.pack3Separate} as three single matches): three full-match credits, offered after a first purchase.</li>
      <li><b>Free extras</b>: the anonymous compatibility check, the friend group chart and the exam-day planner cost nothing. A match made through them opens at the full-match price.</li>
      <li><b>Gift a year ahead, {PRICE_TEXT.year}</b>: the friend&apos;s next year ahead opens in full.</li>
      <li><b>Daily Kalesh, free every day</b>. <b>Full day report, {PRICE_TEXT.dailyDay}</b> (one person, one day). <b>30-day pass, {PRICE_TEXT.dailyPass}</b> (one person, 30 days from the day you buy).</li>
      <li><b>Ask one question, {PRICE_DEEP_TEXT.ask}</b> (one person, one question): free preview of how strong that area is and one line from the chart; the full answer (short answer, why, best months in the next 12, what to do and avoid) is paid.</li>
      <li><b>Big Decisions report, {PRICE_DEEP_TEXT.decide}</b> (one person, the next 24 months): career and job vs business, studies, relationships and marriage timing, money habits, where to live, best months for big moves, simple remedies. What&apos;s inside is free to see.</li>
    </ul>
  );
}

/** No refunds (owner, 16 Dec): digital reports open instantly. Only failed unlocks and duplicate charges are made good. */
export function RefundPolicy() {
  return (
    <>
      <p className="pz__callout"><Icon name="shield" size={20} /><span><b>No refunds or cancellations once a report is unlocked.</b> Everything we sell is a digital report that is made and delivered to you the moment you pay, so a purchase can&apos;t be returned or cancelled after that.</span></p>
      <p>Two things we always put right, whenever you tell us:</p>
      <ul>
        <li><b>You were charged but the report didn&apos;t unlock.</b> Email <Mail /> with the page link or the Razorpay payment ID from your receipt. We unlock it, or if we can&apos;t, return the payment in full.</li>
        <li><b>You were charged twice for the same thing</b>, or a payment failed but money left your account. Email us and we return the extra or failed charge in full.</li>
      </ul>
      <p>Money we return goes back through Razorpay to the original payment method (the same UPI account or card) and usually reaches it within 5 to 7 working days. A payment that fails on its own is normally reversed automatically by your bank.</p>
      <p>Payments are one-time. There are no subscriptions and nothing renews automatically, so there is never anything to cancel.</p>
    </>
  );
}
