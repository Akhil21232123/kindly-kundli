import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AstroApocalypse",
    short_name: "AstroApocalypse",
    description: "Check your situationship's kundli.",
    start_url: "/",
    display: "standalone",
    background_color: "#18143d",
    theme_color: "#18143d",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
