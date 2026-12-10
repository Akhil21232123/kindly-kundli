"use client";
/**
 * Client analytics (PRD 01 §1.4, PRD 02 §1.2). Never send names or birth details.
 * Every event carries anon/session ids, viewport, device class, page, utm_* and ab_variant.
 */
type Props = Record<string, string | number | boolean | null | undefined>;

function sessionId() {
  try {
    let s = sessionStorage.getItem("aa_sid");
    if (!s) { s = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("aa_sid", s); }
    return s;
  } catch { return "nosession"; }
}

function utm(): Props {
  try {
    const q = new URLSearchParams(location.search);
    const out: Props = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) { const v = q.get(k); if (v) out[k] = v.slice(0, 64); }
    if (Object.keys(out).length) sessionStorage.setItem("aa_utm", JSON.stringify(out));
    return Object.keys(out).length ? out : JSON.parse(sessionStorage.getItem("aa_utm") || "{}");
  } catch { return {}; }
}

export const deviceClass = () => (typeof window !== "undefined" && window.innerWidth >= 1024 ? "desktop" : "mobile");

export function track(event: string, props: Props = {}, checkId?: string) {
  try {
    const body = JSON.stringify({
      name: event, scanId: checkId,
      props: {
        ...props, ...utm(), session_id: sessionId(), ts: Date.now(),
        viewport_w: window.innerWidth, viewport_h: window.innerHeight, device_class: deviceClass(),
        page: location.pathname, ab_variant: (window as unknown as { __ab?: string }).__ab ?? "a",
      },
    });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
    else fetch("/api/event", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  } catch { /* analytics never breaks the app */ }
}
