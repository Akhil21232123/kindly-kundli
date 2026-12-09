import { computeDiscount } from "@/lib/discounts";
import { isProduct, PRODUCTS } from "@/lib/products";
import { anonId } from "@/lib/server";

// GET /api/price?product=compat_scan&targetId=abc → what THIS anon would pay. Read-only; checkout recomputes.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const product = u.searchParams.get("product") ?? "compat_scan";
  const targetId = u.searchParams.get("targetId");
  if (!isProduct(product) || (targetId && !/^[A-Za-z0-9]{6,16}$/.test(targetId))) return Response.json({ error: "bad request" }, { status: 400 });
  const listPaise = PRODUCTS[product].paise;
  const d = await computeDiscount(await anonId(false), product);
  const discountPaise = Math.max(0, Math.min(d.total, listPaise - 100));
  return Response.json({ listPaise, payPaise: listPaise - discountPaise, discountPaise, reason: d.reason });
}
