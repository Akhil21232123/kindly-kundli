import "server-only";
import type { ProductId } from "./products";

/**
 * Discount hook called by /api/checkout. The growth agent implements referrals here
 * (₹10 off a referred user's first paid scan, wallet credits, Karma Coin redemption).
 * MUST return a non-negative paise amount, and the final price must stay >= ₹1.
 * `consume` is called only after payment succeeds (from markPaid), to spend credits idempotently.
 */
export async function getDiscountPaise(_anon: string | null, _product: ProductId, _targetId: string): Promise<{ paise: number; reason: string | null }> {
  return { paise: 0, reason: null };
}

export async function onOrderPaid(_order: { id: number; anon_id: string | null; product: ProductId; target_id: string; discount_paise: number }): Promise<void> {
  // growth agent: spend wallet credits, credit referrer (with 24h hold), etc.
}
