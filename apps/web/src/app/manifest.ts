import type { MetadataRoute } from "next";
import { P } from "@/lib/palette";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AstroApocalypse",
    short_name: "AstroApocalypse",
    description: "Check your situationship's kundli.",
    start_url: "/",
    display: "standalone",
    background_color: P.canvas,
    theme_color: P.canvas,
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
