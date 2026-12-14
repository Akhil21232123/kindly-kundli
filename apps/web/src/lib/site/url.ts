/** Canonical site origin: NEXT_PUBLIC_SITE_URL once the domain is live, else Vercel's production URL. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com")).replace(/\/$/, "");
