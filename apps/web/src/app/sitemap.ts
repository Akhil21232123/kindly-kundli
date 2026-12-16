import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/url";

/** Public, indexable pages only. Personal pages (/id, /2027/<id>, /check/<id>, /ask/<id>, /decide/<id>, /v, /me) are never listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") =>
    ({ url: `${SITE_URL}${path}`, changeFrequency, priority });
  return [
    page("/", 1),
    page("/check", 0.9),
    page("/2027", 0.9),
    page("/daily", 0.7, "daily"),
    page("/ask", 0.8),
    page("/decide", 0.8),
    page("/how-we-calculate", 0.5, "monthly"),
    page("/about", 0.4, "monthly"),
    page("/privacy", 0.2, "monthly"),
    page("/terms", 0.2, "monthly"),
    page("/refunds", 0.2, "monthly"),
    page("/contact", 0.3, "monthly"),
    page("/shipping", 0.2, "monthly"),
  ];
}
