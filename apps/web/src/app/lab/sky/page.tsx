import type { Metadata } from "next";
import { SkyLab } from "./SkyLab";
export const metadata: Metadata = { title: "Sky lab", robots: { index: false } };
export default function Page() { return <SkyLab />; }
