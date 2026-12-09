"use client";
import { useEffect } from "react";
import { track } from "./track";

export default function ReportViewed({ scanId }: { scanId: string }) {
  useEffect(() => track("report_viewed", scanId), [scanId]);
  return null;
}
