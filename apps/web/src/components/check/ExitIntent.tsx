"use client";
/**
 * Desktop exit intent (PRD 02 §4.5, AC-24..26). Fine pointers only; cursor leaves through the top edge moving up
 * faster than 0.5 px/ms; ≥ 10s on the page; once per session; never within 60s of another modal, while an
 * overlay/Razorpay is open, or when the parent says no (payment in progress, paid). Never discounts.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Modal, useFinePointer, useIsDesktop } from "@/components/ds";
import { overlayStore } from "@/components/ds/overlay";
import { track } from "@/lib/analytics";

const SEEN = "aa_exit_seen";
let lastOverlayAt = 0;
if (typeof window !== "undefined") overlayStore.subscribe(() => { if (overlayStore.get() > 0) lastOverlayAt = Date.now(); });

export function ExitIntent({ enabled, title, primary, onPrimary, secondary, onSecondary, checkId }: {
  enabled: boolean;
  title: ReactNode;
  primary: string;
  onPrimary: () => void;
  secondary: string;
  onSecondary?: () => void;
  checkId?: string;
}) {
  const fine = useFinePointer();
  const desk = useIsDesktop();
  const [open, setOpen] = useState(false);
  const since = useRef(0);
  const ok = useRef(enabled);
  useEffect(() => { ok.current = enabled; }, [enabled]);

  useEffect(() => {
    if (!fine || !desk) return;
    since.current = Date.now();
    let lastY = -1, lastT = 0, vy = 0;
    const move = (e: MouseEvent) => {
      const t = performance.now();
      if (lastY >= 0 && t > lastT) vy = (e.clientY - lastY) / (t - lastT);
      lastY = e.clientY; lastT = t;
    };
    const out = (e: MouseEvent) => {
      if (e.relatedTarget || e.clientY > 4 || vy > -0.5) return;
      if (!ok.current || Date.now() - since.current < 10_000) return;
      if (overlayStore.get() > 0 || Date.now() - lastOverlayAt < 60_000) return;
      try { if (sessionStorage.getItem(SEEN)) return; sessionStorage.setItem(SEEN, "1"); } catch { /* ignore */ }
      setOpen(true);
      track("exit_modal_view", {}, checkId);
    };
    window.addEventListener("mousemove", move, { passive: true });
    document.addEventListener("mouseout", out);
    return () => { window.removeEventListener("mousemove", move); document.removeEventListener("mouseout", out); };
  }, [fine, desk, checkId]);

  const close = () => setOpen(false);
  return (
    <Modal open={open} onClose={close}>
      <p className="ck-lbl" style={{ margin: "0 40px 10px 0" }}><b>Before you go</b> · saved on this device</p>
      <p className="t-h3" style={{ margin: "0 40px 20px 0" }}>{title}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" size="M" data-autofocus onClick={() => { track("exit_modal_cta", { action: "primary" }, checkId); close(); onPrimary(); }}>{primary}</Button>
        <Button variant="tertiary" onClick={() => { track("exit_modal_cta", { action: "dismiss" }, checkId); close(); onSecondary?.(); }}>{secondary}</Button>
      </div>
    </Modal>
  );
}
export default ExitIntent;
