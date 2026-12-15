"use client";
const done = new Set<string>();
/** Wake a write route's function + DB + engine once per page view (low priority, fire and forget). */
export function warm(path: "/api/id" | "/api/year" | "/api/pair" | "/api/check") {
  if (done.has(path) || typeof window === "undefined") return;
  done.add(path);
  fetch(path, { method: "GET", cache: "no-store", priority: "low" } as RequestInit).catch(() => {});
}
