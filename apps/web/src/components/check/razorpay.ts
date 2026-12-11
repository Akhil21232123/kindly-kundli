"use client";
/** Razorpay Checkout loader (checkout.js, once) + option builder (PRD 01 §5.2, PRD 02 §5.3). */

export type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
export type RzpInstance = { open: () => void; close: () => void; on: (ev: string, cb: (r: { error?: { code?: string; reason?: string; description?: string; metadata?: { payment_id?: string } } }) => void) => void };
type RzpCtor = new (opts: Record<string, unknown>) => RzpInstance;

let loading: Promise<RzpCtor | null> | null = null;
const SRC = "https://checkout.razorpay.com/v1/checkout.js";

/** Resolves to the constructor, or null when the script is blocked / didn't arrive within `timeoutMs` (PRD 02 §6.3). */
export function loadRazorpay(timeoutMs = 5000): Promise<RzpCtor | null> {
  const w = window as unknown as { Razorpay?: RzpCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  loading ??= new Promise<RzpCtor | null>((resolve) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!s) { s = document.createElement("script"); s.src = SRC; s.async = true; document.head.appendChild(s); }
    const t = window.setTimeout(() => resolve(w.Razorpay ?? null), timeoutMs);
    s.addEventListener("load", () => { clearTimeout(t); resolve(w.Razorpay ?? null); });
    s.addEventListener("error", () => { clearTimeout(t); resolve(null); });
  }).then((r) => { if (!r) loading = null; return r; });
  return loading;
}

/** Warm the script when the pricing block is near (no cost if it's already cached). */
export function preloadRazorpay() {
  if (document.querySelector(`link[href="${SRC}"]`)) return;
  const l = document.createElement("link");
  l.rel = "preload"; l.as = "script"; l.href = SRC;
  document.head.appendChild(l);
}

/** theme.color = --trust-500, read at runtime so the token stays the source of truth. */
export const trustColor = () => getComputedStyle(document.documentElement).getPropertyValue("--trust-500").trim() || "#3DDC97";

/** Mobile: UPI intent apps first. Desktop: UPI QR first ("Scan with any UPI app on your phone"). */
export function displayConfig(desktop: boolean) {
  const upiBlock = desktop
    ? { name: "Scan with any UPI app on your phone", instruments: [{ method: "upi", flows: ["qr"] }] }
    : { name: "Pay by UPI app", instruments: [{ method: "upi", flows: ["intent"] }] };
  return {
    display: {
      blocks: { upi: upiBlock, upi_id: { name: "Pay with UPI ID", instruments: [{ method: "upi", flows: ["collect"] }] } },
      sequence: ["block.upi", "block.upi_id"],
      preferences: { show_default_blocks: true },
    },
  };
}
