import { getBoard, type Board } from "@/lib/orbit/boards";
import { anonId, rateLimit } from "@/lib/server";

const BOARDS: Board[] = ["daily", "alltime", "zodiac", "friends"];

// GET /api/orbit/leaderboard?board=daily|alltime|zodiac|friends
export async function GET(req: Request) {
  const me = await anonId(false);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("orbit-lb:" + ip, 120, 60_000)) return Response.json({ error: "slow down" }, { status: 429 });
  const b = new URL(req.url).searchParams.get("board") as Board;
  return Response.json(await getBoard(BOARDS.includes(b) ? b : "daily", me), { headers: { "cache-control": "no-store" } });
}
