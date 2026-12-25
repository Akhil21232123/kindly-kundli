import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/url";
import { NAKSHATRAS, RASHI_LIST } from "@/lib/guide/data";

/** Public, indexable pages only. Personal pages (/id, /forecast/<id>, /check/<id>, /ask/<id>, /decide/<id>, /v, /me) are never listed. */
/** Bump when the public pages' content changes (the daily page changes every day on its own). */
const UPDATED = new Date("2026-12-25");

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") =>
    ({ url: `${SITE_URL}${path}`, lastModified: UPDATED, changeFrequency, priority });
  return [
    page("/", 1),
    page("/check", 0.9),
    page("/forecast", 0.9),
    page("/daily", 0.7, "daily"),
    page("/ask", 0.8),
    page("/decide", 0.8),
    page("/numerology", 0.7),
    page("/daily/exam", 0.6),
    page("/gift", 0.5),
    page("/group", 0.5),
    page("/ambassador", 0.3, "monthly"),
    page("/how-we-calculate", 0.5, "monthly"),
    page("/about", 0.4, "monthly"),
    page("/privacy", 0.2, "monthly"),
    page("/terms", 0.2, "monthly"),
    page("/refunds", 0.2, "monthly"),
    page("/contact", 0.3, "monthly"),
    page("/shipping", 0.2, "monthly"),
    // guides (25 Dec): one page per nakshatra and per rashi
    page("/nakshatra", 0.6, "monthly"),
    page("/rashi", 0.6, "monthly"),
    ...NAKSHATRAS.map((n) => page(`/nakshatra/${n.slug}`, 0.5, "monthly")),
    ...RASHI_LIST.map((r) => page(`/rashi/${r.slug}`, 0.5, "monthly")),
  ];
}
