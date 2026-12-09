"use client";

export function track(name: string, scanId?: string, props?: object) {
  try {
    const body = JSON.stringify({ name, scanId, props });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
    else fetch("/api/event", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  } catch {}
}
