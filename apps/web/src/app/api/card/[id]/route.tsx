import { MODE_LABEL } from "@/lib/copy";
import { getCheck } from "@/lib/checks";
import { D, FactTable, Foot, M, mono, P, qrData, renderCard, SealedBar, SITE, Strip, Wordmark } from "@/lib/features/card";
import { fullReport, getScan } from "@/lib/scan";
import { background } from "@/lib/server";

const PENDING_VERDICT = "The stars have spoken. Full report inside.";
/** v2 checks use the v2 report's verdict (cached, generated once); legacy v1 scans keep the v1 copy. */
async function paidVerdict(scan: NonNullable<Awaited<ReturnType<typeof getScan>>>) {
  const check = await getCheck(scan.id);
  if (!check) return (await fullReport(scan)).verdict;
  const { getReport } = await import("@/lib/writer");
  const st = await getReport(check, check.unlocked_tier ?? "match", background, false);
  return st.status === "ready" && st.report.verdict ? st.report.verdict : PENDING_VERDICT;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).toUpperCase();

/**
 * GET /api/card/:id?fmt=story|square -> PNG share card (9:16 or 1:1), typeset like a report cover.
 * Unpaid: the SEALED bar and no digits at all (CLAUDE.md rule 2: no digit, no digit count). Paid: the real score + verdict.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const fmt = new URL(req.url).searchParams.get("fmt") === "square" ? "square" : "story";
  const scan = await getScan(id);
  if (!scan) return new Response("not found", { status: 404 });

  const m = scan.result;
  const names = scan.hide_names ? ["Person A", "Person B"] : [scan.a_nick, scan.b_nick];
  const short = (s: string) => (s.length > 12 ? s.slice(0, 11) + "…" : s);
  const verdict = scan.paid ? await paidVerdict(scan) : null;
  const qr = await qrData(`${SITE}/c/${id}`);
  const rows = [
    ["Sun", m.a.sun_sign_western, m.b.sun_sign_western],
    ["Moon", m.a.moon.rashi, m.b.moon.rashi],
    ["Nakshatra", m.a.moon.nakshatra, m.b.moon.nakshatra],
    ["Lagna", m.a.lagna?.rashi ?? "No time", m.b.lagna?.rashi ?? "No time"],
  ];

  const res = await renderCard({
    fmt,
    cache: !scan.paid ? "public, max-age=300" : verdict !== PENDING_VERDICT ? "public, max-age=86400" : "public, max-age=60",
    children: ({ big, mark }) => (
      <>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Wordmark mark={mark} size={big ? 40 : 32} />
          <div style={{ display: "flex", marginTop: big ? 40 : 24 }}>
            <Strip left={`Check no. ${id} · ${MODE_LABEL[scan.mode]}`} right={fmtDate(scan.created_at)} size={big ? 22 : 19} />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontFamily: D, fontWeight: 800, fontSize: big ? 132 : 80, lineHeight: 0.9, letterSpacing: -1 }}>
            <span>{short(names[0])}</span><span style={{ color: P.signalInk, margin: "0 22px" }}>×</span><span>{short(names[1])}</span>
          </div>
          <div style={{ display: "flex", marginTop: big ? 52 : 18 }}>
            <FactTable head={["", short(names[0]), short(names[1])]} rows={big ? rows : rows.filter((r) => r[0] !== "Lagna")} size={big ? 32 : 23} />
          </div>
        </div>

        {scan.paid ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <div style={{ display: "flex", fontFamily: M, fontWeight: 500, fontSize: big ? 300 : 150, lineHeight: 0.8, letterSpacing: -14 }}>{String(Math.round(m.guna_milan.score_100))}</div>
              <div style={{ display: "flex", fontFamily: M, fontSize: big ? 72 : 52, color: P.ink3, marginLeft: 16, marginBottom: 6 }}>/100</div>
            </div>
            <div style={mono(big ? 20 : 17, { color: P.ink3, marginTop: 18 })}>{`Score · unsealed · Guna Milan ${m.guna_milan.total}/36`}</div>
            <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: big ? 56 : 36, lineHeight: 1.02, marginTop: big ? 30 : 12, maxWidth: 900 }}>{verdict}</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <SealedBar w={big ? 460 : 300} h={big ? 220 : 112} />
              <div style={{ display: "flex", fontFamily: M, fontSize: big ? 72 : 52, color: P.ink3, marginLeft: 16 }}>/100</div>
            </div>
            <div style={{ ...mono(big ? 20 : 17, { color: P.ink, marginTop: 18, alignItems: "center" }) }}>
              <div style={{ display: "flex", width: 12, height: 12, background: P.signal, marginRight: 12 }} />Sealed · unlock to read
            </div>
            <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: big ? 64 : 38, lineHeight: 0.98, marginTop: big ? 30 : 12, maxWidth: 900 }}>Score sealed. Check yours before you text back.</div>
          </div>
        )}

        <Foot qr={qr} path={`/c/${id}`} cta={scan.paid ? "Check yours before you text back." : "Your turn. Free in 30 seconds."} big={big} />
      </>
    ),
  });
  return res;
}
