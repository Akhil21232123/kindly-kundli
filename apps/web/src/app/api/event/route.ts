import { anonId, rateLimit, track } from "@/lib/server";

const BLOCKED = new Set(["payment_success", "checkout_opened", "hook_viewed", "refund"]); // server-only events

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("ev:" + ip, 120, 60_000)) return new Response(null, { status: 204 });
  const b = (await req.json().catch(() => ({}))) as { name?: string; scanId?: string; props?: object };
  if (!b.name || BLOCKED.has(b.name)) return new Response(null, { status: 204 });
  await track(b.name, { anon: await anonId(true), scanId: b.scanId?.slice(0, 16) ?? null, props: b.props ?? {} });
  return new Response(null, { status: 204 });
}
