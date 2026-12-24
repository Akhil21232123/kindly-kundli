/** Shared legal copy. Prices from lib/pricing.ts; contact from NEXT_PUBLIC_GRIEVANCE_EMAIL (fallback hello@…). */
import { Icon } from "@/components/ds/Icon";
import { GRIEVANCE_EMAIL } from "@/lib/site/business";
import { PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";

export const CONTACT = GRIEVANCE_EMAIL;
export const Mail = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export function PriceList() {
  return (
    <ul>
      <li><b>My day today (Daily Kalesh), completely free</b>: the full Panchang, Chandra note, Rahu Kaal and your good and bad hours, every day.</li>
      <li><b>Your kundli, free preview</b>: your birth-night sky, Chandra rashi, nakshatra, yoni, gana, your kundli chart and where every graha was. <b>Kundli in detail, {PRICE_TEXT.kundli}</b> (one person): yogas, Mangal Dosh with cancellations, the dated dasha timeline, navamsa and house lords.</li>
      <li><b>Kundli milan, free preview</b>: both people&apos;s charts side by side and your pair type. <b>Match in detail, {PRICE_TEXT.match}</b> (opens for both people): score out of 36, all 8 kootas, doshas, fights, red flags, survival tips, the next 12 months. The other person can pay through a pay link.</li>
      <li><b>Your year ahead, free preview</b>: the year&apos;s theme, best and toughest month, Shani check, dasha periods, two life areas. <b>Full year, {PRICE_TEXT.year}</b> (one person): all nine life areas, travel windows, all twelve months with good days.</li>
      <li><b>Numerology, free</b>: Mulank, Bhagyank and name number for Life, Love or Business. <b>Numerology in detail, {PRICE_TEXT.numerology}</b> (one reading): Lo Shu grid, the four pinnacles and the remedies of your grahas.</li>
      <li><b>Free extras</b>: the anonymous compatibility check, the friend group chart and the exam-day planner cost nothing. A match made through them opens at the match-in-detail price.</li>
      <li><b>Gift a year ahead, {PRICE_TEXT.year}</b>: the friend&apos;s next year ahead opens in full.</li>
      <li><b>Ask one question, {PRICE_DEEP_TEXT.ask}</b> (one person, one question): free preview of how strong that area is and one line from the chart; the full answer (short answer, why, best months in the next 12, what to do and avoid) is paid.</li>
      <li><b>Big Decisions report, {PRICE_DEEP_TEXT.decide}</b> (one person, the next 24 months): career and job vs business, studies, relationships and marriage timing, money habits, where to live, best months for big moves, simple remedies. A free preview (two true lines from your chart) comes first.</li>
      <li>Bought earlier: a split match, a bundle, a 3-match pack or a Daily pass you already paid for keeps working.</li>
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
