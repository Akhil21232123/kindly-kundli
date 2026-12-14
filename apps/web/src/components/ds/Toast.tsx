"use client";
/**
 * Toast (design v3 §5): a mono status line, ink with paper text and a square tone marker; bottom-left on desktop,
 * above the sticky bar on mobile; auto-dismiss after 4s; announced politely. Mount <Toaster/> once (layout does).
 *   const { show } = useToast(); show("No worries — your result is saved.");
 */
import { useEffect, type ReactNode } from "react";
import { createStore, useStore } from "./hooks";
import { Icon, type IconName } from "./Icon";

export type ToastOptions = {
  tone?: "default" | "success" | "error" | "trust";
  icon?: IconName;
  action?: { label: string; onClick: () => void };
  /** ms, default 4000 */
  duration?: number;
};
type Item = ToastOptions & { id: number; message: ReactNode; leaving?: boolean };

const store = createStore<Item[]>([]);
let seq = 0;

export function toast(message: ReactNode, opts: ToastOptions = {}): number {
  const id = ++seq;
  store.set((list) => [...list.slice(-2), { id, message, ...opts }]);
  return id;
}
export function dismissToast(id: number) {
  store.set((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  window.setTimeout(() => store.set((list) => list.filter((t) => t.id !== id)), 200);
}
export function useToast() {
  return { show: toast, dismiss: dismissToast };
}

const ICON: Record<NonNullable<ToastOptions["tone"]>, IconName> = { default: "info", success: "check", error: "alert", trust: "shield" };

function ToastItem({ t }: { t: Item }) {
  useEffect(() => {
    const ms = t.duration ?? 4000;
    const h = window.setTimeout(() => dismissToast(t.id), ms);
    return () => clearTimeout(h);
  }, [t.id, t.duration]);
  const tone = t.tone ?? "default";
  return (
    <div className={`ds-toast ds-toast--${tone}${t.leaving ? " is-leaving" : ""}`}>
      <span className="ds-toast__icon" aria-hidden="true" data-icon={t.icon ?? ICON[tone]} />
      <div className="ds-toast__msg">{t.message}</div>
      {t.action && (
        <button type="button" className="ds-toast__action" onClick={() => { t.action!.onClick(); dismissToast(t.id); }}>{t.action.label}</button>
      )}
      <button type="button" className="ds-iconbtn ds-iconbtn--sm" aria-label="Dismiss" onClick={() => dismissToast(t.id)}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export function Toaster() {
  const list = useStore(store, [] as Item[]);
  return (
    <div className="ds-toaster" role="status" aria-live="polite" aria-relevant="additions text">
      {list.map((t) => <ToastItem key={t.id} t={t} />)}
    </div>
  );
}
export default Toaster;
