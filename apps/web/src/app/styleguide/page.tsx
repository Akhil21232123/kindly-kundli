import type { Metadata } from "next";
import Styleguide from "./Styleguide";
import "./styleguide.css";

export const metadata: Metadata = { title: "Design system · AstroApocalypse", robots: { index: false, follow: false } };

export default function StyleguidePage() {
  return <Styleguide />;
}
