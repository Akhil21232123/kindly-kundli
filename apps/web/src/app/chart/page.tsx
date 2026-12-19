/**
 * "My Chart" (header): always the birth form (owner, 19 Dec: details first every time; the same details open the
 * same chart from the database). Saved charts are under "My profile" (/me), behind sign-in.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "My chart", robots: { index: false } };

export default function Page() {
  redirect("/?start=1");
}
