/**
 * Purchase email (owner, 24 Dec): a short "it's open" note with the link, sent after a paid order opens. Sends only
 * when RESEND_API_KEY is set and EMAIL_FROM is an address on a domain verified in Resend (astroapocalypse.com needs
 * its DNS records first); otherwise it does nothing. Never blocks or fails the unlock. No birth details in the mail.
 */
import { q } from "@/lib/db";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://astroapocalypse.com";
const WHAT: Record<string, { name: string; path: (id: string) => string }> = {
  compat_scan: { name: "Your match in detail", path: (id) => `/check/${id}` },
  match_bundle: { name: "Your match in detail", path: (id) => `/check/${id}` },
  year_full: { name: "Your year ahead, in full", path: (id) => `/forecast/${id}` },
  year_gift: { name: "The year ahead you gifted", path: (id) => `/gift/${id}` },
  kundli_detail: { name: "Your kundli in detail", path: (id) => `/id/${id}` },
  numerology_detail: { name: "Numerology in detail", path: () => `/numerology` },
  ask_question: { name: "Your answer", path: (id) => `/ask/${id}` },
  decide_report: { name: "Your Big Decisions report", path: (id) => `/decide/${id}` },
};

export async function sendReceipt(o: { user_id: string | null; product: string; target_id: string; amount_paise: number }) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  const w = WHAT[o.product];
  if (!key || !from || !o.user_id || !w) return;
  try {
    const rows = await q<{ email: string | null }>(`select email from auth.users where id=$1`, [o.user_id]);
    const to = rows[0]?.email;
    if (!to) return;
    const url = SITE + w.path(o.target_id);
    const paid = o.amount_paise > 0 ? `₹${(o.amount_paise / 100).toFixed(0)}` : null;
    const text = `${w.name} is open.\n\nRead it here: ${url}\n\n${paid ? `You paid ${paid}, one time. ` : ""}It stays in your account, under My profile, on any phone you sign in on.\n\nComputed from your details, written with AI help. AI can make mistakes.\n\nAstroApocalypse`;
    const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.55;color:#14110a;max-width:520px">
<p style="font-size:20px;font-weight:700;margin:0 0 12px">${w.name} is open</p>
<p><a href="${url}" style="display:inline-block;background:#F4D27A;color:#14110a;padding:12px 22px;border-radius:99px;text-decoration:none;font-weight:600">Read it</a></p>
<p>${paid ? `You paid ${paid}, one time. ` : ""}It stays in your account, under My profile, on any phone you sign in on.</p>
<p style="color:#777;font-size:13px">Computed from your details, written with AI help. AI can make mistakes.<br>AstroApocalypse</p></div>`;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: `${w.name} is open`, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("receipt email", r.status, (await r.text()).slice(0, 200));
  } catch (e) {
    console.error("receipt email", e);
  }
}
