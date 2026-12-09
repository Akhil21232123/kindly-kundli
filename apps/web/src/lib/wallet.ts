import "server-only";
import { q } from "./db";

/** Wallet credits (paise). Rewards are held 24h (available_at), reversed rows don't count. */
export async function getWallet(anon: string) {
  const rows = await q<{ available: string; pending: string }>(
    `select coalesce(sum(amount_paise) filter (where available_at <= now()), 0) as available,
            coalesce(sum(amount_paise) filter (where available_at > now() and amount_paise > 0), 0) as pending
       from wallet_ledger where anon_id = $1 and reversed_at is null`,
    [anon],
  );
  // A refund-reversal after spending can make the raw sum negative; never show or spend below 0.
  return { availablePaise: Math.max(0, Number(rows[0]?.available ?? 0)), pendingPaise: Number(rows[0]?.pending ?? 0) };
}

/** Idempotent per order. Records the spend even if the balance moved meanwhile (negative = owed). */
export async function spendWallet(anon: string, paise: number, orderId: number) {
  if (paise <= 0) return;
  await q(
    `insert into wallet_ledger(anon_id, amount_paise, kind, order_id, idem_key) values ($1, $2, 'spend', $3, $4)
     on conflict (idem_key) do nothing`,
    [anon, -paise, orderId, `spend:${orderId}`],
  );
}
