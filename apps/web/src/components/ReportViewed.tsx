"use client";
import { useEffect } from "react";
import { track } from "./track";

/** Logs report_viewed. (The home-screen offer lives in the root layout: components/ux/InstallPrompt.tsx.) */
export default function ReportViewed({ scanId }: { scanId: string; installPrompt?: boolean }) {
  useEffect(() => track("report_viewed", scanId), [scanId]);
  return null;
}
