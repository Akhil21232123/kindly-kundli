import { cleanProps } from "@/lib/event-props";
import { anonId, rateLimit, track } from "@/lib/server";

// Server-only events: the client can never fire these (payment truth comes from markPaid / the report route).
const BLOCKED = new Set(["payment_success", "report_unlocked", "checkout_opened", "hook_viewed", "refund", "check_created", "signup_complete", "checks_claimed"]);

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("ev:" + ip, 120, 60_000)) return new Response(null, { status: 204 });
  // sendBeacon posts text/plain or application/json; read as text either way
  const b = (await req.text().then((t) => JSON.parse(t)).catch(() => ({}))) as { name?: string; scanId?: string; checkId?: string; props?: unknown };
  if (!b.name || BLOCKED.has(b.name)) return new Response(null, { status: 204 });
  const id = (b.checkId ?? b.scanId)?.slice(0, 16);
  await track(b.name, { anon: await anonId(false), scanId: id && /^[A-Za-z0-9]{6,16}$/.test(id) ? id : null, props: cleanProps(b.props) });
  return new Response(null, { status: 204 });
}
