"use client";
/**
 * Client helpers for the money path: FreeResult cache (so /check/[id] renders instantly after "Reveal"),
 * the on-device "My checks" list (PRD 01 §3.5.4 / AC-32), relationship copy and small formatters.
 * Nicknames only: birth details never go to localStorage.
 */
import type { IconName } from "@/components/ds";
import type { FreeResult } from "@/lib/check-view";
import type { TierId } from "@/lib/pricing";
import type { Report } from "@/lib/writer/report";
import { KOOTA_TITLE } from "@/lib/writer/facts";

export type { FreeResult };
export type Relationship = FreeResult["relationship"];
export type SquadInfo = { inviteUrl: string; members: number; max: number };
export type ReportReady = Report & { status: "ready"; squad?: SquadInfo };

export const RELS: Record<Relationship, { label: string; icon: IconName; them: string; kicker: string }> = {
  partner: { label: "Partner", icon: "partner", them: "Your partner", kicker: "Partner check" },
  crush: { label: "Crush", icon: "crush", them: "Your crush", kicker: "Crush check" },
  ex: { label: "Ex", icon: "ex", them: "Your ex", kicker: "Ex check" },
  bestie: { label: "Bestie", icon: "bestie", them: "Your bestie", kicker: "Bestie check" },
  cofounder: { label: "Cofounder", icon: "cofounder", them: "Your cofounder", kicker: "Cofounder check" },
  roommate: { label: "Roommate", icon: "roommate", them: "Your roommate", kicker: "Roommate check" },
};

/** The 8 koota names in classical order (shown locked before payment, PRD 02 §5.1). Varna's label is never shown. */
export const KOOTA_ORDER = ["varna", "vashya", "tara", "yoni", "graha_maitri", "gana", "bhakoot", "nadi"] as const;
export const kootaTitle = (id: string) => KOOTA_TITLE[id] ?? id;

/** "a 7" / "an 8" */
export const article = (d: string) => (d === "8" ? "an" : "a");
/** First digit + one locked "?" per hidden digit, e.g. "7?" (never the exact score). */
export const scoreMask = (r: FreeResult) => r.score.firstDigit + "?".repeat(Math.max(0, r.score.digits - 1));

/* ---------- FreeResult cache (module scope = survives client navigations) ---------- */
const results = new Map<string, FreeResult>();
export const cacheResult = (r: FreeResult) => { results.set(r.id, r); };
export const cachedResult = (id: string) => results.get(id) ?? null;

/* ---------- On-device "My checks" ---------- */
export type LocalCheck = { id: string; names: [string, string]; relationship: Relationship; firstDigit: string; unlocked: TierId | null; createdAt: number };
const LS = "aa_checks";

export function localChecks(): LocalCheck[] {
  try { return JSON.parse(localStorage.getItem(LS) || "[]") as LocalCheck[]; } catch { return []; }
}
function writeLocal(list: LocalCheck[]) {
  try { localStorage.setItem(LS, JSON.stringify(list.slice(0, 50))); } catch { /* private mode */ }
}
export function saveLocalCheck(r: FreeResult) {
  const list = localChecks().filter((c) => c.id !== r.id);
  const prev = localChecks().find((c) => c.id === r.id);
  list.unshift({
    id: r.id, names: [r.people[0].label, r.people[1].label], relationship: r.relationship,
    firstDigit: r.score.firstDigit, unlocked: r.unlocked, createdAt: prev?.createdAt ?? Date.now(),
  });
  writeLocal(list);
}
export function markLocalUnlocked(id: string, tier: TierId) {
  writeLocal(localChecks().map((c) => (c.id === id ? { ...c, unlocked: tier } : c)));
  const r = results.get(id);
  if (r) results.set(id, { ...r, unlocked: tier });
}
export function removeLocalCheck(id: string) {
  writeLocal(localChecks().filter((c) => c.id !== id));
  results.delete(id);
}

/* ---------- Pending payment (survives an OS-killed tab, PRD 01 §5.3) ---------- */
export type PendingPay = { checkId: string; tier: TierId; orderId: string; at: number };
const PAY = "aa_pay";
export function savePending(p: PendingPay) { try { sessionStorage.setItem(PAY, JSON.stringify(p)); } catch { /* ignore */ } }
export function readPending(checkId: string): PendingPay | null {
  try {
    const p = JSON.parse(sessionStorage.getItem(PAY) || "null") as PendingPay | null;
    return p && p.checkId === checkId && Date.now() - p.at < 30 * 60_000 ? p : null;
  } catch { return null; }
}
export function clearPending() { try { sessionStorage.removeItem(PAY); } catch { /* ignore */ } }

/** Numbers/degrees in evidence chips are set in mono (PRD 03 §2.1). */
export const isDataChip = (c: string) => /\d/.test(c);

export const SITE_HOST = "astroapocalypse.com";
