/**
 * The "how it works" text and FAQ under each tool page, in plain English (Class 8–10 reading level), every Jyotish
 * term explained once. Facts only about what the site computes; no promises about marriage, health or money.
 * Prices come from lib/pricing.
 */
import Link from "next/link";
import { PRICE_TEXT } from "@/lib/pricing";
import { Explainer } from "./Explainer";

export function MatchExplainer() {
  return (
    <Explainer id="km" deva="कुंडली मिलान कैसे होता है" title="How Kundli Milan works" faq={[
      { q: "What is a good Guna Milan score?", a: "Classical texts treat 18 out of 36 as the usual minimum and 24 or more as strong. The score is only one part of a match: Nadi, Bhakoot and Mangal Dosh, and their cancellations, matter too. We show what each part means. We never predict how a relationship or marriage will go." },
      { q: "Can I match kundlis without the birth time?", a: "Yes. Without a time we use noon. Most Guna Milan points depend on each person's Chandra rashi and nakshatra, which usually stay the same through the day. If one could change on that date, we tell you. Mangal Dosh needs the houses, so it is more reliable with the real time." },
      { q: "Is kundli matching by name accurate?", a: "Matching by name guesses a nakshatra from the first sound of the name. It is a shortcut. We match from real birth details instead, so each person's Chandra position is computed, not guessed." },
      { q: "Is Kundli Milan free here?", a: `The match receipt, with both charts and your pair type, is free. The full match (the exact score, all 8 kootas, doshas, red flags and the next 12 months) is ${PRICE_TEXT.match} one time and opens for both people. You can split it ${PRICE_TEXT.split[0]} + ${PRICE_TEXT.split[1]}.` },
    ]}>
      <p><b>Kundli Milan</b> (also called kundli matching or Guna Milan) compares two birth charts the classical way. From each person&apos;s birth date, time and city we compute their <b>Chandra rashi</b> (the sign Chandra was in at birth) and <b>nakshatra</b> (the star it sat in).</p>
      <p>Then we score the eight <b>kootas</b>, or tests, of the Ashtakoota system: 36 points in all. They cover things like temperament (Gana), attraction (Yoni), friendship between the rashi lords (Graha Maitri), Bhakoot and Nadi.</p>
      <h3>Doshas, with their cancellations</h3>
      <p>We also check <b>Mangal Dosh</b> (Mangal in certain houses of either chart), <b>Nadi dosh</b> and <b>Bhakoot dosh</b>, and the classical rules that cancel them. A dosh is never shown without its exceptions.</p>
      <h3>Real positions, not guesses</h3>
      <p>Positions come from Drik Ganita astronomy with the sidereal zodiac and Lahiri ayanamsa, the same method as Indian panchangs. The same details always give the same result. <Link href="/how-we-calculate">See how we calculate</Link>.</p>
    </Explainer>
  );
}

export function YearExplainer() {
  return (
    <Explainer id="yr" deva="आपका 2027 कैसे बनता है" title="How your 2027 forecast is worked out" faq={[
      { q: "Is this the same as a 2027 horoscope for my zodiac sign?", a: "No. A sign horoscope is written for everyone with the same sign. Yours is computed from your own birth minute and city: your Chandra rashi, your nakshatra, your dasha periods and your Ashtakavarga." },
      { q: "Will it tell me if Sade Sati runs in 2027?", a: "Yes, if it is yours. Sade Sati is the seven and a half years when Shani moves through the rashi before your Chandra rashi, your Chandra rashi, and the one after it. Dhaiya is a shorter two and a half year stretch. We check both from your chart and show the dates only if they apply to you." },
      { q: "Do I need my birth time?", a: "It helps but it isn't required. Without it we use noon. Transits from your Chandra rashi usually stay the same; the house-based parts are more exact with the real time." },
      { q: "How much does it cost?", a: `The preview is free: your year's theme, your best and toughest months and two life areas. The full year, with all nine areas and all twelve months, is ${PRICE_TEXT.year} one time. With a 30-day Daily pass it is ${PRICE_TEXT.yearDaily}.` },
    ]}>
      <p>Your 2027 is read from three things in your own birth chart, not from your sign alone.</p>
      <h3>Gochar (transits)</h3>
      <p>Where the slow grahas, Shani, Guru, Rahu and Ketu, move through 2027, counted from your Chandra rashi. We also check <b>vedha</b>, a position that blocks a good transit.</p>
      <h3>Dasha (your running periods)</h3>
      <p>The Vimshottari <b>Mahadasha</b> and <b>Antardasha</b> running for you in 2027. A dasha is a period ruled by one graha, worked out from your birth nakshatra.</p>
      <h3>Ashtakavarga (strength points)</h3>
      <p>A points table from your chart that shows how strong each transit is for you in particular. A transit counts more when the dasha, your chart and the transit all point the same way.</p>
      <p>The result is your year&apos;s theme, your best and toughest months, and what to expect in career, studies, love, travel and more. These are tendencies and timing windows, not fixed outcomes.</p>
    </Explainer>
  );
}

export function DailyExplainer() {
  return (
    <Explainer id="dk" deva="रोज़ का कलेश क्या है" title="What's in your Daily Kalesh" faq={[
      { q: "What is Rahu Kaal?", a: "Rahu Kaal is a window of about 90 minutes each day, set by the weekday and your city's sunrise and sunset. Many people avoid starting new things in it. Yamaganda and Gulika are two similar windows. The page shows all three for your city." },
      { q: "What is choghadiya?", a: "Choghadiya splits the day and the night into eight parts each. Each part is marked good, neutral or poor for starting things. Abhijit is a strong window around local midday." },
      { q: "What does kalesh mean?", a: "Kalesh is everyday trouble, like arguments and small fights. The kalesh meter is a fun score for how bumpy today looks for your Chandra rashi, from today's panchang and transits." },
      { q: "Is the Daily Kalesh free?", a: `Yes. The meter, the day's one line, Rahu Kaal and who to go easy on are free every day. The full day report (hour by hour, do's and don'ts, people, work, love and a remedy) is ${PRICE_TEXT.dailyDay} for one day or ${PRICE_TEXT.dailyPass} for 30 days, one time, no auto-debit.` },
    ]}>
      <p>Each day is worked out from the real <b>panchang</b> (the Indian almanac) for your city: sunrise, <b>tithi</b> (the lunar day), nakshatra, yoga and karana. Then we look at where the grahas move today, counted from your Chandra rashi.</p>
      <h3>Good and bad hours for your city</h3>
      <p>Rahu Kaal, Yamaganda and Gulika, the day&apos;s choghadiya and the Abhijit window all depend on local sunrise, so we work them out for the city you pick.</p>
      <h3>Your rashi, or your own chart</h3>
      <p>The free meter works from your Chandra rashi. If you make your sky, it also uses your nakshatra and your chart&apos;s Ashtakavarga, so two people with the same rashi can get different days. Want a good exam slot? Try the <Link href="/daily/exam">exam-day best time</Link>.</p>
    </Explainer>
  );
}
