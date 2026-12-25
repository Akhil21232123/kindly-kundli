/**
 * /llms.txt: a plain summary of the site for AI answer engines (ChatGPT, Perplexity, Gemini, Claude): what each page
 * does, how it's calculated, what's free and what costs what. Prices come from lib/pricing.
 */
import { PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";
import { GRIEVANCE_EMAIL, BUSINESS_NAME, BUSINESS_ADDRESS } from "@/lib/site/business";
import { SITE_URL } from "@/lib/site/url";

export function GET() {
  const u = SITE_URL;
  const body = `# AstroApocalypse

> Real Vedic astrology (Jyotish) from your exact birth sky, explained in plain English for young Indians. Birth charts, Kundli Milan (36-point Guna Milan), a year-ahead forecast by Gochar and Dasha, and a Daily Kalesh forecast with Rahu Kaal and choghadiya for your city. Free to start; one-time payments in rupees by UPI. Readings are written with AI help from the computed facts; AI can make mistakes. No predictions about health, money or marriage outcomes.

## Who makes it
- AstroApocalypse was founded by Akhil Chowdary Alla (co-founder; also founder of Menyou) and Jinay Gada (co-founder), in Bengaluru, India.

## How it is calculated
- Planet (graha) positions: Drik Ganita astronomy (Swiss Ephemeris), sidereal zodiac, Lahiri ayanamsa, whole-sign houses. The same birth details always give the same chart.
- Matching: the classical Ashtakoota Guna Milan (8 kootas, 36 points), plus Mangal Dosh, Nadi dosh and Bhakoot dosh with their classical cancellations.
- Year forecast: Gochar (transits of Shani, Guru, Rahu, Ketu) from the Chandra rashi with vedha, Vimshottari Mahadasha/Antardasha, Ashtakavarga, Sade Sati and Dhaiya.
- Daily: the panchang for the chosen city (sunrise, tithi, nakshatra, yoga, karana), Rahu Kaal, Yamaganda, Gulika, choghadiya, Abhijit, transits from the Chandra rashi.
- An AI model only rewrites computed facts into plain English; it never computes the astrology.
- Details: ${u}/how-we-calculate

## Pages
- [Home: your birth chart](${u}/): enter birth date, city and (optional) time; get Chandra rashi, nakshatra, yoni, gana, a North Indian kundli and the graha table free; the kundli in detail (yogas, Mangal Dosh, dated dasha timeline, navamsa, house lords) ${PRICE_TEXT.kundli}.
- [Kundli Milan](${u}/check): match two people from their birth details. Free match receipt; the exact score out of 36 and the full report ${PRICE_TEXT.match}, which opens for both people.
- [Your year ahead](${u}/forecast): the year from Gochar and Dasha. Free preview (theme, best and toughest months, two life areas); full year with nine areas and twelve months ${PRICE_TEXT.year}.
- [Daily Kalesh](${u}/daily): today's kalesh meter, Rahu Kaal and choghadiya for your city and Chandra rashi. Completely free, including the full day report.
- [Exam-day best time](${u}/daily/exam): clean choghadiya windows, Rahu Kaal, Tara Bala and Chandra Bala for an exam date and city. Free.
- [Ask one question](${u}/ask): one question about career, studies, love, marriage timing, money habits, business, travel, family or yourself, answered from the chart for the next 12 months. ${PRICE_DEEP_TEXT.ask}.
- [Big Decisions report](${u}/decide): career and job vs business, studies and abroad, relationships and marriage timing, money habits, where to live, best months, remedies; next 24 months. ${PRICE_DEEP_TEXT.decide}.
- [Numerology](${u}/numerology): free Indian numerology from full name and birth date: Mulank, Bhagyank, Chaldean name number, each with its ruling graha; Life, Love (two-person number match) or Business (business name check). Numerology in detail (Lo Shu grid, pinnacles, remedies) ${PRICE_TEXT.numerology}.
- [Friend group chart](${u}/group): who clicks with whom in a group of 2 to 8 friends. Free.
- [Gift a year ahead](${u}/gift): buy someone their full year ahead. ${PRICE_TEXT.year}.

## Guides
- ${u}/nakshatra : all 27 nakshatras (deity, symbol, ruling graha, gana, yoni, nadi, padas), one page each, e.g. ${u}/nakshatra/punarvasu
- ${u}/rashi : all 12 rashis (lord, element, nature, nakshatras), one page each, e.g. ${u}/rashi/mesha

## Policies
- Payments: one-time, via Razorpay (UPI and cards). No subscriptions, no auto-debit.
- Refunds: digital reports open instantly, so no refunds once unlocked; failed unlocks and duplicate charges are fixed or returned. ${u}/refunds
- Privacy: nicknames only; birth details are deleted automatically after 30 days; the AI never sees names or birth details. ${u}/privacy
- Run by ${BUSINESS_NAME}, ${BUSINESS_ADDRESS}. Contact: ${GRIEVANCE_EMAIL}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
