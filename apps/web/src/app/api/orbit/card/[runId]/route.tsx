import { D, FactTable, featureCard, M, mono, P } from "@/lib/features/card";
import { q } from "@/lib/db";
import { dailyRankOf } from "@/lib/orbit/boards";
import { signName } from "@/lib/orbit/content";

// No emoji/zodiac glyphs on the card: next/og would fetch them from a CDN at render time.
import { obitById } from "@/lib/orbit/obituaries";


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
  const modeLabel = run.mode === "daily" ? "Daily Doomsday" : run.mode === "duel" ? "Duel" : "Practice";
  return featureCard({
    fmt: square ? "square" : "story", tag: `Last Orbit · ${modeLabel}`, id: runId, path: `/orbit/r/${runId}`, cta: "Tap. Don't die. Beat my score.",
    body: (big) => (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={mono(big ? 22 : 18, { color: P.ink3 })}>{`${name}${sign ? " · " + sign : ""} · ${day}`}</div>
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: big ? 26 : 14 }}>
          <div style={{ display: "flex", fontFamily: M, fontWeight: 500, fontSize: big ? 280 : 150, lineHeight: 0.9, letterSpacing: -10 }}>{String(run.score)}</div>
          <div style={{ display: "flex", fontFamily: M, fontSize: big ? 56 : 40, color: P.ink3, marginLeft: 14 }}>pts</div>
        </div>
        <div style={{ display: "flex", marginTop: big ? 44 : 28 }}>
          <FactTable size={big ? 30 : 24} rows={[["Survived", `${(run.ticks / 60).toFixed(1)} s`], ...(rank ? [["Rank today", `${rank.rank} of ${rank.total}`]] : []), ["Obituary", (obit?.rarity ?? "common").toUpperCase()]]} />
        </div>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: big ? 60 : 42, lineHeight: 1.02, marginTop: big ? 40 : 20 }}>{`“${obit?.text ?? "Saturn is no more."}”`}</div>
      </div>
    ),
  });
}
