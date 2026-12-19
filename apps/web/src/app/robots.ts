import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/url";

/** Previews are never indexed. Production: public pages only; personal results, APIs and parked features stay out. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/r/", "/gift/", "/id/", "/v/", "/c/", "/s/", "/check/", "/forecast/new", "/ask/", "/decide/", "/me", "/auth/", "/lab", "/styleguide", "/orbit", "/quest", "/leaderboard", "/roast", "/decode", "/squad"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
