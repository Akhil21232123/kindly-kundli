/**
 * Site-wide structured data (schema.org) for search and answer engines: who runs the site, what it is, what each
 * reading costs. Prices come from lib/pricing (the single price source); nothing here is shown on the page itself.
 */
import { PRICE, PRICE_DEEP } from "@/lib/pricing";
import { BUSINESS_ADDRESS, BUSINESS_NAME, GRIEVANCE_EMAIL } from "./business";
import { SITE_URL } from "./url";

const ORG_ID = `${SITE_URL}/#org`;
const inr = (paise: number) => (paise / 100).toFixed(2);

export const SITE_DESCRIPTION =
  "Real Vedic astrology (Jyotish) from your exact birth sky, explained in plain English: free birth chart with Chandra rashi and nakshatra, Kundli Milan with the 36-point Guna Milan, your year ahead by Gochar and Dasha, and a Daily Kalesh forecast with Rahu Kaal and choghadiya for your city.";

export const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORG_ID,
  name: "AstroApocalypse",
  legalName: BUSINESS_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  email: GRIEVANCE_EMAIL,
  address: { "@type": "PostalAddress", streetAddress: BUSINESS_ADDRESS.split(",")[0], addressLocality: "Bengaluru", addressRegion: "Karnataka", addressCountry: "IN" },
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: GRIEVANCE_EMAIL, areaServed: "IN", availableLanguage: ["en", "hi"] },
};

export const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#site`,
  name: "AstroApocalypse",
  url: SITE_URL,
  inLanguage: "en-IN",
  description: SITE_DESCRIPTION,
  publisher: { "@id": ORG_ID },
};

const offer = (name: string, paise: number, path: string) => ({ "@type": "Offer", name, price: inr(paise), priceCurrency: "INR", url: `${SITE_URL}${path}`, availability: "https://schema.org/InStock" });

/** The app and its one-time prices (home page). Free parts are listed at ₹0. */
export const APP_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${SITE_URL}/#app`,
  name: "AstroApocalypse",
  url: SITE_URL,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Any (web browser)",
  inLanguage: "en-IN",
  description: SITE_DESCRIPTION,
  publisher: { "@id": ORG_ID },
  offers: [
    offer("Birth chart (Rashi Patra) and kundli preview", 0, "/"),
    offer("Kundli in detail: yogas, Mangal Dosh, dasha timeline, navamsa", PRICE.kundli, "/"),
    offer("Kundli Milan receipt", 0, "/check"),
    offer("Full Kundli Milan report (36-point Guna Milan), opens for both people", PRICE.match, "/check"),
    offer("Your year ahead preview", 0, "/forecast"),
    offer("Your year ahead, in full", PRICE.year, "/forecast"),
    offer("Daily Kalesh: full day report", 0, "/daily"),
    offer("Numerology: Mulank, Bhagyank, name number", 0, "/numerology"),
    offer("Numerology in detail: Lo Shu grid, pinnacles, remedies", PRICE.numerology, "/numerology"),
    offer("Ask one question", PRICE_DEEP.ask, "/ask"),
    offer("Big Decisions report", PRICE_DEEP.decide, "/decide"),
  ],
};
