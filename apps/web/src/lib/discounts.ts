import "server-only";
// Growth agent: referral, wallet credit and Karma Coin discounts (PRD 5.11, 6).
import { q } from "./db";
import { getCoinBalance, spendCoins } from "@/lib/engagement/coins";
import { PRODUCTS, rupees, type ProductId } from "./products";
import { friendDiscountPaise, markFriendDiscountUsed, ensureReferral, rewardReferrer } from "./referral";
import { getWallet, spendWallet } from "./wallet";

const COIN_PAISE = 10;          // 100 coins = ₹10 (PRD §6)
export const MAX_COIN_PAISE = 2000;    // max ₹20 off per order via coins

export type DiscountBreakdown = { friend: number; wallet: number; coin: number; coins: number; total: number; reason: string | null };

/** Pure pricing read: friend's ₹10 off, then wallet credit, then Karma Coins. Never below ₹1. */
export async function computeDiscount(anon: string | null, product: ProductId): Promise<DiscountBreakdown> {
  const none = { friend: 0, wallet: 0, coin: 0, coins: 0, total: 0, reason: null };
  const spec = PRODUCTS[product];
  if (!anon || !spec) return none;
  let room = spec.paise - 100;

  const friend = Math.min(await friendDiscountPaise(anon), room);
  room -= friend;
  const wallet = Math.min((await getWallet(anon)).availablePaise, room);
  room -= wallet;

  let coin = 0;
  try {
    const bal = await getCoinBalance(anon);
    coin = Math.floor(Math.min(bal * COIN_PAISE, MAX_COIN_PAISE, room) / 100) * 100; // whole rupees
  } catch (e) {
    console.error("coin balance failed", e);
  }
  const parts = [
    friend && `${rupees(friend)} off from your friend's link`,
    wallet && `${rupees(wallet)} wallet credit`,
    coin && `${coin / COIN_PAISE} Karma Coins (${rupees(coin)})`,
  ].filter(Boolean);
  const total = friend + wallet + coin;
  return { friend, wallet, coin, coins: coin / COIN_PAISE, total, reason: parts.length ? parts.join(" + ") : null };
}

/**
 * Discount hook called by /api/checkout. Records what was priced so onOrderPaid spends exactly that.
 * MUST return a non-negative paise amount, and the final price must stay >= ₹1.
 */
export async function getDiscountPaise(anon: string | null, product: ProductId, targetId: string): Promise<{ paise: number; reason: string | null }> {
  const d = await computeDiscount(anon, product);
  if (anon && d.total > 0) {
    await q(
      `insert into discount_quotes(anon_id, product, target_id, friend_paise, wallet_paise, coin_paise) values ($1,$2,$3,$4,$5,$6)`,
      [anon, product, targetId, d.friend, d.wallet, d.coin],
    );
  }
  return { paise: d.total, reason: d.reason };
}

/** Called by markPaid exactly once per order (status transition); every step is also idempotent per order id. */
export async function onOrderPaid(order: { id: number; anon_id: string | null; product: ProductId; target_id: string; discount_paise: number }): Promise<void> {
  const anon = order.anon_id;
  if (!anon) return;
  try {
    if (order.discount_paise > 0) {
      const quote = await q<{ friend_paise: number; wallet_paise: number; coin_paise: number }>(
        `select friend_paise, wallet_paise, coin_paise from discount_quotes
          where anon_id=$1 and product=$2 and target_id=$3
            and created_at <= (select created_at from orders where id=$4)
            and friend_paise + wallet_paise + coin_paise = $5
          order by created_at desc limit 1`,
        [anon, order.product, order.target_id, order.id, order.discount_paise],
      );
      // No matching quote should not happen; charge it to the wallet so credit is never spent twice.
      const qd = quote[0] ?? { friend_paise: 0, wallet_paise: order.discount_paise, coin_paise: 0 };
      if (qd.friend_paise > 0) await markFriendDiscountUsed(anon, order.id);
      await spendWallet(anon, qd.wallet_paise, order.id);
      if (qd.coin_paise > 0) {
        const ok = await spendCoins(anon, qd.coin_paise / COIN_PAISE, `checkout:${order.product}`, `order:${order.id}`);
        if (!ok) console.warn("coin spend failed for order", order.id);
      }
    }
    await ensureReferral(anon, order.id);
    await rewardReferrer(order.id);
  } catch (e) {
    // Payment is already recorded; never fail the unlock because of growth bookkeeping.
    console.error("onOrderPaid failed", order.id, e);
  }
}
