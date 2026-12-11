import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { q } from "@/lib/db";
import { dailyRankOf } from "@/lib/orbit/boards";
import { signName } from "@/lib/orbit/content";
import { P } from "@/lib/palette";

// No emoji/zodiac glyphs on the card: next/og would fetch them from a CDN at render time.
import { obitById } from "@/lib/orbit/obituaries";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

// GET /api/orbit/card/:runId?fmt=square -> PNG share card (9:16 default, 1:1 with fmt=square)
export async function GET(req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  if (!/^[A-Za-z0-9]{4,16}$/.test(runId)) return new Response("not found", { status: 404 });
  const square = new URL(req.url).searchParams.get("fmt") === "square";
  const [run] = await q<{ anon_id: string; score: number; ticks: number; mode: string; day: string; ranked: boolean; obit_id: number; sign: number | null; display_name: string | null; hidden: boolean | null }>(
    `select r.anon_id, r.score, r.ticks, r.mode, r.day::text as day, r.ranked, r.obit_id, r.sign, p.display_name, p.hidden
       from orbit_runs r left join orbit_players p on p.anon_id = r.anon_id where r.id = $1`, [runId]);
  if (!run) return new Response("not found", { status: 404 });

  const day = run.day;
  const rank = run.ranked ? await dailyRankOf(run.anon_id, day) : null;
  const obit = obitById(run.obit_id);
  const name = run.display_name && !run.hidden ? run.display_name : "A doomed player";
  const sign = signName(run.sign);
  const short = `${SITE.replace(/^https?:\/\//, "")}/orbit/r/${runId}`;
  const mascot = "data:image/svg+xml;base64," + (await readFile(join(process.cwd(), "public", "mascot", "pose-01.svg"))).toString("base64");
  const W = 1080, H = square ? 1080 : 1920;
  const modeLabel = run.mode === "daily" ? "DAILY DOOMSDAY" : run.mode === "duel" ? "DUEL" : "PRACTICE";
  const rarityColor = obit?.rarity === "legendary" ? P.pink : obit?.rarity === "rare" ? P.info : P.secondary;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: square ? 64 : 90,
        background: P.canvas, color: P.bone, fontFamily: "sans-serif", border: `12px solid ${P.lime}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34 }}>
          <div style={{ display: "flex", fontWeight: 900, letterSpacing: 4 }}>LAST ORBIT</div>
          <div style={{ display: "flex", padding: "10px 24px", borderRadius: 999, border: `3px solid ${P.lime}`, color: P.lime, fontWeight: 700 }}>{modeLabel}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mascot} width={square ? 220 : 380} height={square ? 220 : 380} alt="" />
          <div style={{ display: "flex", fontSize: square ? 34 : 42, marginTop: square ? 24 : 48, color: P.secondary }}>
            {`${name}${sign ? " · " + sign : ""}`}
          </div>
          <div style={{ display: "flex", fontSize: square ? 200 : 280, fontWeight: 900, lineHeight: 1, color: P.lime, marginTop: 10 }}>{run.score}</div>
          <div style={{ display: "flex", fontSize: square ? 32 : 40, color: P.secondary }}>
            {`survived ${(run.ticks / 60).toFixed(1)}s${rank ? `  ·  #${rank.rank} of ${rank.total} today` : ""}`}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: square ? 28 : 60, maxWidth: 900 }}>
            <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, color: rarityColor, fontWeight: 800 }}>{`OBITUARY · ${(obit?.rarity ?? "common").toUpperCase()}`}</div>
            <div style={{ display: "flex", fontSize: square ? 38 : 48, textAlign: "center", lineHeight: 1.25, marginTop: 14 }}>{`"${obit?.text ?? "Saturn is no more."}"`}</div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color: P.lime }}>Beat my score →</div>
            <div style={{ display: "flex", fontSize: 30, color: P.secondary }}>{short}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 24, color: P.muted }}>
            <div style={{ display: "flex" }}>TAP. DON&apos;T DIE.</div>
            <div style={{ display: "flex", fontSize: 20 }}>For entertainment only</div>
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": "public, max-age=300" } },
  );
}
