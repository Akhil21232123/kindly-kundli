"use client";
import { useEffect } from "react";
import { track } from "./track";
import InstallPrompt from "./ux/InstallPrompt";

/** Logs report_viewed and, now that the user has seen value, offers the PWA install once. */
export default function ReportViewed({ scanId, installPrompt = true }: { scanId: string; installPrompt?: boolean }) {
  useEffect(() => track("report_viewed", scanId), [scanId]);
  return installPrompt ? <InstallPrompt /> : null;
}
